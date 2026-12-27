type Child = Node | string | false | null | undefined;

// text is always set with textContent, so nothing from the agent or the api can inject markup
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Record<string, string> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
  for (const child of children) {
    if (child === false || child === null || child === undefined) continue;
    element.append(
      typeof child === 'string' ? document.createTextNode(child) : child,
    );
  }
  return element;
}
