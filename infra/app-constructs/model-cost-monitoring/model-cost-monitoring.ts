import * as cdk from 'aws-cdk-lib';
import * as budgets from 'aws-cdk-lib/aws-budgets';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as actions from 'aws-cdk-lib/aws-cloudwatch-actions';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as subscriptions from 'aws-cdk-lib/aws-sns-subscriptions';
import { Construct } from 'constructs';

// us dollars per million tokens
export interface ModelPrices {
  input: number;
  cacheRead: number;
  cacheWrite: number;
  output: number;
}

interface ModelCostMonitoringProps {
  // used to name the dashboard, alarm and budget
  name: string;
  // the model or inference profile id the agent calls, which bedrock uses as the metric's ModelId
  modelId: string;
  prices: ModelPrices;
  // alarm when the estimated model cost of an hour goes over this
  hourlyCostAlarmUsd: number;
  // the actual bill for the whole account, for every service
  monthlyBudgetUsd: number;
  // empty for no emails
  alertEmail: string;
}

// shows and alerts on spend, it does not stop it. bedrock's metrics are per model for the account and
// region, so anything else calling the same model is counted too
export class ModelCostMonitoring extends Construct {
  public readonly dashboard: cloudwatch.Dashboard;

  constructor(scope: Construct, id: string, props: ModelCostMonitoringProps) {
    super(scope, id);

    const {
      name,
      modelId,
      prices,
      hourlyCostAlarmUsd,
      monthlyBudgetUsd,
      alertEmail,
    } = props;

    const hour = cdk.Duration.hours(1);
    // the charts use short steps so a spike stands out, the alarm uses the total for the hour
    const step = cdk.Duration.minutes(5);

    const modelMetric = (
      metricName: string,
      label: string,
      statistic = 'Sum',
      period = step,
    ) =>
      new cloudwatch.Metric({
        namespace: 'AWS/Bedrock',
        metricName,
        dimensionsMap: { ModelId: modelId },
        statistic,
        label,
        period,
      });

    const tokenMetrics = (period: cdk.Duration) => ({
      input: modelMetric('InputTokenCount', 'Input', 'Sum', period),
      cacheRead: modelMetric(
        'CacheReadInputTokenCount',
        'Cache read',
        'Sum',
        period,
      ),
      cacheWrite: modelMetric(
        'CacheWriteInputTokenCount',
        'Cache write',
        'Sum',
        period,
      ),
      output: modelMetric('OutputTokenCount', 'Output', 'Sum', period),
    });

    const estimatedCostPer = (period: cdk.Duration) =>
      new cloudwatch.MathExpression({
        label: 'Estimated cost (USD)',
        expression: `(FILL(input,0)*${prices.input} + FILL(cacheRead,0)*${prices.cacheRead} + FILL(cacheWrite,0)*${prices.cacheWrite} + FILL(output,0)*${prices.output}) / 1000000`,
        usingMetrics: tokenMetrics(period),
        period,
      });
    const estimatedCost = estimatedCostPer(step);

    const topic = new sns.Topic(this, `${id}AlertsTopic`, { enforceSSL: true });
    // enforceSSL replaces the topic's default policy, so the alarm needs its own permission to publish
    topic.addToResourcePolicy(
      new iam.PolicyStatement({
        actions: ['sns:Publish'],
        principals: [new iam.ServicePrincipal('cloudwatch.amazonaws.com')],
        resources: [topic.topicArn],
        conditions: {
          StringEquals: { 'aws:SourceAccount': cdk.Stack.of(this).account },
        },
      }),
    );
    if (alertEmail) {
      topic.addSubscription(new subscriptions.EmailSubscription(alertEmail));
    } else {
      cdk.Annotations.of(this).addWarningV2(
        'gilmore-rail:no-alert-email',
        'alertEmail is empty in app-config, so nobody is emailed when the cost alarm or budget is reached',
      );
    }

    const alarm = estimatedCostPer(hour).createAlarm(
      this,
      `${id}HourlyCostAlarm`,
      {
        alarmName: `${name}-model-cost`,
        alarmDescription: `The estimated cost of ${modelId} went over $${hourlyCostAlarmUsd} in an hour`,
        threshold: hourlyCostAlarmUsd,
        evaluationPeriods: 1,
        comparisonOperator:
          cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      },
    );
    alarm.addAlarmAction(new actions.SnsAction(topic));

    this.dashboard = new cloudwatch.Dashboard(this, `${id}Dashboard`, {
      dashboardName: `${name}-model-usage`,
      defaultInterval: cdk.Duration.days(1),
      // keep the 5 minute steps when the time range changes, or "per 5 minutes" would be wrong
      periodOverride: cloudwatch.PeriodOverride.INHERIT,
      widgets: [
        [
          new cloudwatch.SingleValueWidget({
            title: 'Estimated model cost for the time range (USD)',
            metrics: [estimatedCost],
            setPeriodToTimeRange: true,
            liveData: true,
            width: 8,
            height: 6,
          }),
          new cloudwatch.SingleValueWidget({
            title: 'Model calls for the time range',
            metrics: [modelMetric('Invocations', 'Calls')],
            setPeriodToTimeRange: true,
            liveData: true,
            width: 8,
            height: 6,
          }),
          new cloudwatch.AlarmWidget({
            title: 'Hourly cost alarm',
            alarm,
            width: 8,
            height: 6,
          }),
        ],
        [
          new cloudwatch.GraphWidget({
            title: 'Estimated model cost per 5 minutes (USD)',
            left: [estimatedCost],
            leftYAxis: { min: 0, showUnits: false },
            // include the current step, which cloudwatch hides until it is complete
            liveData: true,
            width: 12,
          }),
          new cloudwatch.GraphWidget({
            title: 'Tokens per 5 minutes',
            left: Object.values(tokenMetrics(step)),
            stacked: true,
            leftYAxis: { min: 0, showUnits: false },
            // include the current step, which cloudwatch hides until it is complete
            liveData: true,
            width: 12,
          }),
        ],
        [
          new cloudwatch.GraphWidget({
            title: 'Model calls and failures per 5 minutes',
            left: [
              modelMetric('Invocations', 'Calls'),
              modelMetric('InvocationClientErrors', 'Client errors'),
              modelMetric('InvocationServerErrors', 'Server errors'),
              modelMetric('InvocationThrottles', 'Throttled'),
            ],
            leftYAxis: { min: 0, showUnits: false },
            // include the current step, which cloudwatch hides until it is complete
            liveData: true,
            width: 12,
          }),
          new cloudwatch.GraphWidget({
            title: 'Model response time (ms)',
            left: [
              modelMetric('InvocationLatency', 'Average', 'Average'),
              modelMetric('InvocationLatency', 'p95', 'p95'),
            ],
            leftYAxis: { min: 0, showUnits: false },
            // include the current step, which cloudwatch hides until it is complete
            liveData: true,
            width: 12,
          }),
        ],
      ],
    });

    const notify = (
      notificationType: 'ACTUAL' | 'FORECASTED',
      threshold: number,
    ): budgets.CfnBudget.NotificationWithSubscribersProperty => ({
      notification: {
        notificationType,
        comparisonOperator: 'GREATER_THAN',
        threshold,
        thresholdType: 'PERCENTAGE',
      },
      subscribers: [{ subscriptionType: 'EMAIL', address: alertEmail }],
    });

    new budgets.CfnBudget(this, `${id}MonthlyBudget`, {
      budget: {
        budgetName: `${name}-monthly`,
        budgetType: 'COST',
        timeUnit: 'MONTHLY',
        budgetLimit: { amount: monthlyBudgetUsd, unit: 'USD' },
        // aws credits would otherwise hide the real usage until they run out
        costTypes: { includeCredit: false, includeRefund: false },
      },
      notificationsWithSubscribers: alertEmail
        ? [
            notify('ACTUAL', 80),
            notify('ACTUAL', 100),
            notify('FORECASTED', 100),
          ]
        : undefined,
    });
  }
}
