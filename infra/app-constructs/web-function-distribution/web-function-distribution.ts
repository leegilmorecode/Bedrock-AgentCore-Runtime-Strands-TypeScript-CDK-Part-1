import * as cdk from 'aws-cdk-lib';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as iam from 'aws-cdk-lib/aws-iam';
import type * as lambda from 'aws-cdk-lib/aws-lambda';
import type * as s3 from 'aws-cdk-lib/aws-s3';

import { Construct } from 'constructs';

interface WebFunctionDistributionProps {
  // must be in the same stack: the endpoint policy and the distribution reference each other
  webFunction: lambda.WebFunction;
  // the path pattern served by the web function, i.e. /v1/*
  apiPathPattern: string;
  // the single page app served from s3 as the default behaviour
  site: s3.IBucket;
  comment?: string;
}

export class WebFunctionDistribution extends Construct {
  public readonly distribution: cloudfront.Distribution;

  constructor(
    scope: Construct,
    id: string,
    props: WebFunctionDistributionProps,
  ) {
    super(scope, id);

    const { webFunction, apiPathPattern, site, comment } = props;

    const originAccessControl = new cloudfront.FunctionUrlOriginAccessControl(
      this,
      `${id}Oac`,
      {
        description: 'OAC for a Lambda Web Function origin',
        signing: cloudfront.Signing.SIGV4_ALWAYS_AMZ_AUTH,
      },
    );

    // no web function origin class yet (aws/aws-cdk#39434), so an https origin with the oac by id.
    // a server-sent event stream goes quiet while the model thinks: the bff sends heartbeats
    // well inside this read timeout, which is the gap cloudfront allows between packets
    const apiOrigin = new origins.HttpOrigin(webFunction.endpoint.domainName, {
      protocolPolicy: cloudfront.OriginProtocolPolicy.HTTPS_ONLY,
      originSslProtocols: [cloudfront.OriginSslPolicy.TLS_V1_2],
      originAccessControlId: originAccessControl.originAccessControlId,
      readTimeout: cdk.Duration.seconds(60),
    });

    const apiResponseHeadersPolicy = new cloudfront.ResponseHeadersPolicy(
      this,
      `${id}ApiResponseHeadersPolicy`,
      {
        comment: 'Removes Lambda Web Function internal response headers',
        removeHeaders: ['lambda-web-logstream'],
      },
    );

    const siteResponseHeadersPolicy = new cloudfront.ResponseHeadersPolicy(
      this,
      `${id}SiteResponseHeadersPolicy`,
      {
        comment: 'Security headers for the console',
        securityHeadersBehavior: {
          contentSecurityPolicy: {
            contentSecurityPolicy:
              "default-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
            override: true,
          },
          contentTypeOptions: { override: true },
          frameOptions: {
            frameOption: cloudfront.HeadersFrameOption.DENY,
            override: true,
          },
          referrerPolicy: {
            referrerPolicy: cloudfront.HeadersReferrerPolicy.NO_REFERRER,
            override: true,
          },
          strictTransportSecurity: {
            accessControlMaxAge: cdk.Duration.days(365),
            includeSubdomains: true,
            override: true,
          },
        },
      },
    );

    this.distribution = new cloudfront.Distribution(this, `${id}Distribution`, {
      comment,
      defaultRootObject: 'index.html',
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(site),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        responseHeadersPolicy: siteResponseHeadersPolicy,
        compress: true,
      },
      additionalBehaviors: {
        [apiPathPattern]: {
          origin: apiOrigin,
          viewerProtocolPolicy:
            cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
          // no caching, so no compression either, which would buffer the event stream
          cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
          originRequestPolicy:
            cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
          responseHeadersPolicy: apiResponseHeadersPolicy,
          compress: false,
        },
      },
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
    });

    webFunction.endpoint.grants.invoke(
      new iam.ServicePrincipal('cloudfront.amazonaws.com', {
        conditions: {
          ArnLike: { 'aws:SourceArn': this.distribution.distributionArn },
        },
      }),
    );
  }
}
