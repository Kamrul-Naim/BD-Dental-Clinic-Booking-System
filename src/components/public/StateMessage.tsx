interface Props {
  title: string;
  body?: string;
  /** A short line addressed to the site owner. */
  owner?: string;
  action?: { label: string; onClick: () => void };
  alert?: boolean;
}

/** Empty, error and setup messages on the public site. */
export function StateMessage({ title, body, owner, action, alert }: Props) {
  return (
    <div className="state-message" role={alert ? 'alert' : undefined}>
      <p className="state-title">{title}</p>
      {body ? <p>{body}</p> : null}
      {owner ? (
        <p className="state-owner">
          <strong>For the site owner:</strong> {owner}
        </p>
      ) : null}
      {action ? (
        <button type="button" className="btn btn-secondary" onClick={action.onClick}>
          {action.label}
        </button>
      ) : null}
    </div>
  );
}
