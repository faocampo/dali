export function votingActionName(actionAndCard: string): RegExp {
  const literal = actionAndCard.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${literal}, Your votes: \\d+$`);
}
