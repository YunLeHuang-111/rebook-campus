import type { Listing } from '../../contracts';
import { collectPublishIssues } from '../../services/listingValidation';

export type PublishErrors = Record<string, string>;
type Checkable = Parameters<typeof collectPublishIssues>[0];

function formKeyOf(field: string): string {
  if (field === 'priceTwd') return 'price';
  if (field === 'chapterConditions') return 'chapters';
  if (/^defects\.\d+$/.test(field)) return 'defects';
  let match = /^courseUses\.(\d+)\.(\w+)$/.exec(field);
  if (match) return `course.${match[1]}.${match[2]}`;
  match = /^chapterConditions\.(\d+)\.(\w+)$/.exec(field);
  if (match) return `chapter.${match[1]}.${match[2] === 'photoUrls' ? 'photos' : match[2]}`;
  return field;
}

export function validateForPublish(listing: Checkable | Pick<Listing, keyof Checkable>): PublishErrors {
  const errors: PublishErrors = {};
  for (const issue of collectPublishIssues(listing)) {
    const key = formKeyOf(issue.field);
    if (!(key in errors)) errors[key] = issue.message;
  }
  return errors;
}
