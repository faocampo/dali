type VoteStepperProps = {
  count: number;
  addLabel: string;
  removeLabel: string;
  addDisabled: boolean;
  removeDisabled: boolean;
  pending?: boolean;
  cardId?: string;
  onAdd(): void;
  onRemove(): void;
};

/** A single vote chip shared by canvas anchors and ballot rows. */
export function VoteStepper({ count, addLabel, removeLabel, addDisabled, removeDisabled, pending, cardId, onAdd, onRemove }: VoteStepperProps) {
  return <div className="vote-stepper" data-has-votes={count > 0} aria-busy={pending || undefined}>
    <button className="vote-stepper__remove voting-badge-remove" aria-label={removeLabel} title="Remove one vote" disabled={removeDisabled} onClick={event => { event.stopPropagation(); onRemove(); }}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12" /></svg>
    </button>
    <button className="vote-stepper__add voting-badge" data-voting-badge={cardId} aria-label={addLabel} aria-description="Add one vote" title="Add one vote" disabled={addDisabled} onClick={event => { event.stopPropagation(); onAdd(); }}>
      <span className="vote-stepper__count" aria-hidden="true">{count}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12" /></svg>
    </button>
  </div>;
}
