'use client';

export default function WiringPrintButton({label}: {label: string}) {
  return <button type="button" className="wiring-print-button" onClick={() => window.print()}>{label}</button>;
}
