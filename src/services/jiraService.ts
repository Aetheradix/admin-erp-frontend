/**
 * Jira integration service (infrastructure layer).
 *
 * Owns every interaction with the third-party Jira host: the connection flag
 * stored in `localStorage`, the Basic-auth REST call used to create an issue.
 * Presentation code must go through these functions instead of touching
 * `fetch` or `localStorage` itself.
 *
 * Note: credentials are sent directly to the configured Jira host — never
 * through untrusted third-party CORS proxies (e.g. allorigins.win).
 */

const CONNECTION_FLAG_KEY = 'jira_connection_active';
const CONFIG_KEY = 'jira_integration_config';

export interface JiraConnectionConfig {
  hostUrl: string;
  email: string;
  apiToken: string;
  projectKey: string;
  issueType?: string;
}

export interface CreateJiraIssueInput {
  summary: string;
  description: string;
}

export type CreateJiraIssueResult =
  /** The issue was created; `issueLink` can be embedded in the task. */
  | { status: 'created'; issueKey: string; issueLink: string }
  /** Jira is not connected / the stored config is incomplete — silently skip. */
  | { status: 'skipped' }
  /** Jira answered with a non-2xx response. */
  | { status: 'failed'; responseText: string }
  /** The request itself failed (network error, invalid stored config, …). */
  | { status: 'error'; error: unknown };

/** Whether the user marked the Jira integration as active. */
export function isJiraConnected(): boolean {
  return localStorage.getItem(CONNECTION_FLAG_KEY) === 'true';
}

/** Whether a Jira configuration blob is stored (valid or not). */
export function hasJiraConfig(): boolean {
  return Boolean(localStorage.getItem(CONFIG_KEY));
}

/** Convenience flag used by the UI to decide whether to offer Jira sync. */
export function isJiraSyncAvailable(): boolean {
  return isJiraConnected() && hasJiraConfig();
}

/**
 * Creates a Jira issue with the stored credentials.
 *
 * The caller is expected to have checked {@link isJiraSyncAvailable} first;
 * this function still degrades to `{ status: 'skipped' }` when nothing usable
 * is stored, and to `{ status: 'error' }` when the stored config cannot be
 * parsed or the request throws.
 */
export async function createJiraIssue(
  input: CreateJiraIssueInput
): Promise<CreateJiraIssueResult> {
  try {
    if (!isJiraConnected() || !hasJiraConfig()) return { status: 'skipped' };

    const stored = localStorage.getItem(CONFIG_KEY);
    const config = JSON.parse(stored ?? 'null') as Partial<JiraConnectionConfig>;
    const { hostUrl, email, apiToken, projectKey, issueType } = config;

    if (!hostUrl || !email || !apiToken || !projectKey) return { status: 'skipped' };

    const cleanHostUrl = hostUrl.replace(/\/$/, '');
    const targetUrl = `${cleanHostUrl}/rest/api/2/issue`;
    const credentialsBase64 = btoa(`${email}:${apiToken}`);

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${credentialsBase64}`,
        Accept: 'application/json',
      },
      body: JSON.stringify({
        fields: {
          project: { key: projectKey },
          summary: input.summary,
          description: input.description || '',
          issuetype: { name: issueType || 'Task' },
        },
      }),
    });

    if (response.ok) {
      const payload = (await response.json()) as { key?: string };
      const issueKey = payload.key ?? '';
      return {
        status: 'created',
        issueKey,
        issueLink: `${cleanHostUrl}/browse/${issueKey}`,
      };
    }

    const responseText = await response.text();
    return { status: 'failed', responseText };
  } catch (error) {
    return { status: 'error', error };
  }
}
