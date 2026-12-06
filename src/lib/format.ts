const longDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const issueDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const authorList = new Intl.ListFormat('en-GB', { style: 'long', type: 'conjunction' });

export function formatLongDate(isoDate: string): string {
  return longDate.format(new Date(isoDate));
}

export function formatIssueDate(isoDate: string): string {
  return issueDate.format(new Date(isoDate));
}

export function formatShortDate(isoDate: string): string {
  return shortDate.format(new Date(isoDate));
}

export function formatAuthors(authors: string[]): string {
  return authorList.format(authors);
}
