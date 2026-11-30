// Meet answers a signed-in request marked as a frame with Google's 403, so its pane requests go out as a page (R-104).
export const PAGE_DESTINATION_HOSTS = ['meet.google.com'];

export function buildSessionRules({ tabIds, hosts }: { tabIds: number[]; hosts: string[] }): chrome.declarativeNetRequest.Rule[] {
  if (tabIds.length === 0 || hosts.length === 0) return [];
  const base = { tabIds, resourceTypes: ['sub_frame' as chrome.declarativeNetRequest.ResourceType], requestDomains: hosts };
  return [
    {
      id: 1,
      priority: 1,
      action: { type: 'modifyHeaders' as chrome.declarativeNetRequest.RuleActionType, responseHeaders: [{ header: 'x-frame-options', operation: 'remove' as chrome.declarativeNetRequest.HeaderOperation }] },
      condition: { ...base },
    },
    {
      id: 2,
      priority: 1,
      action: { type: 'modifyHeaders' as chrome.declarativeNetRequest.RuleActionType, responseHeaders: [{ header: 'content-security-policy', operation: 'remove' as chrome.declarativeNetRequest.HeaderOperation }] },
      condition: { ...base, responseHeaders: [{ header: 'content-security-policy', values: ['*frame-ancestors*'] }] },
    },
    ...pageDestinationRules(tabIds, hosts),
  ];
}

// Only hosts the user has allowed in the split view, so a site that is not embedded never sees the rewritten header.
function pageDestinationRules(tabIds: number[], hosts: string[]): chrome.declarativeNetRequest.Rule[] {
  const targets = PAGE_DESTINATION_HOSTS.filter(target => hosts.some(host => target === host || target.endsWith(`.${host}`)));
  if (!targets.length) return [];
  return [{
    id: 3,
    priority: 1,
    action: { type: 'modifyHeaders' as chrome.declarativeNetRequest.RuleActionType, requestHeaders: [{ header: 'sec-fetch-dest', operation: 'set' as chrome.declarativeNetRequest.HeaderOperation, value: 'document' }] },
    condition: { tabIds, resourceTypes: ['sub_frame' as chrome.declarativeNetRequest.ResourceType], requestDomains: targets },
  }];
}
