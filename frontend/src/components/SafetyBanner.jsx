import React from 'react';
import { AlertTriangle, ExternalLink, PhoneCall } from 'lucide-react';

export default function SafetyBanner() {
  return (
    <div className="border-b border-amber-500/30 bg-amber-950/60 px-4 py-2 text-xs text-amber-100">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>
            <strong>Life-Safety Notice:</strong> DisasterRelief coordinates community and NGO aid — it does{' '}
            <strong>not</strong> replace official emergency services. For immediate danger, call{' '}
            <strong className="text-white">112</strong>.
          </span>
        </div>
        <div className="flex items-center gap-4 text-amber-200">
          <a
            href="https://112.gov.in/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-white underline"
          >
            <PhoneCall className="h-3.5 w-3.5" /> 112 ERSS
          </a>
          <a
            href="https://ndma.gov.in/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-white underline"
          >
            NDMA India <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
