import { useState } from 'react';
import { Icon } from '../components/ui/Icon';

export function ShareLink() {
  const url = `${window.location.origin}/#book`;
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="share-link">
      <code>{url}</code>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => void copy()}>
        <Icon name={copied ? 'check' : 'copy'} size={16} />
        {copied ? 'Link copied' : 'Copy link'}
      </button>
      <span className="sr-only" role="status">
        {copied ? 'Link copied' : ''}
      </span>
    </div>
  );
}
