import type {Guide, GuideLocale} from '@/lib/guides';
import {wiringCopy} from '@/lib/wiring-copy';
import WiringPrintButton from './wiring-print-button';
import './wiring-diagrams.css';

type WireColor = 'black' | 'red' | 'blue' | 'white' | 'yellow';
type Wire = {color: WireColor; label: string; terminal: string; unused?: boolean};

// Keep the connector labels and conductor colors fixed. Only the visible
// explanations are localized; rows and diagrams share the guide's text data.
function WireRows({wires}: {wires: Wire[]}) {
  return <ul className="wiring-rows">
    {wires.map(({color, label, terminal, unused}) => (
      <li className="wiring-wire-row" key={color}>
        <span className="wiring-lead-label">{label}</span>
        <span aria-hidden="true" className={`wiring-line wiring-line-${color}${unused ? ' wiring-line-unused' : ''}`} />
        <span className={unused ? 'wiring-insulated' : 'wiring-terminal'}>{terminal}</span>
      </li>
    ))}
  </ul>;
}

function ConnectionGroup({from, to, wires}: {from: string; to: string; wires: Wire[]}) {
  return <div className="wiring-group">
    <div className="wiring-group-head"><span>{from}</span><span>{to}</span></div>
    <WireRows wires={wires}/>
  </div>;
}

function LockPicture({magnetic}: {magnetic: boolean}) {
  return <div aria-hidden="true" className={`wiring-lock-picture ${magnetic ? 'wiring-magnet' : 'wiring-strike'}`}>
    <span/><i/>
  </div>;
}

export default function WiringDiagrams({guide, locale}: {guide: Guide; locale: GuideLocale}) {
  if (!guide.wiringDiagrams || !guide.connectionTables) return null;
  const c = wiringCopy[locale];
  const [standalone, parallel] = guide.wiringDiagrams;
  const [moduleTable, lockTable, retrofitTable] = guide.connectionTables;
  const safety = guide.sections[1];
  const standaloneColors: WireColor[] = ['black', 'red', 'blue', 'white', 'yellow'];
  const retrofitColors: WireColor[] = ['red', 'black', 'white', 'blue', 'yellow'];
  const aWires = moduleTable.rows.map(([label, terminal], i) => ({
    color: standaloneColors[i], label, terminal: i === 4 ? c.isolated : terminal, unused: i === 4,
  }));
  const bWires = retrofitTable.rows.map(([label, terminal], i) => ({
    color: retrofitColors[i], label, terminal: i === 4 ? c.isolated : terminal, unused: i === 4,
  }));
  const notice = <aside className="wiring-safety"><strong>{safety.heading}</strong><p>{safety.paragraphs[0]}</p><p>{safety.paragraphs[1]}</p></aside>;
  return <section className="wiring-diagrams" aria-label={guide.eyebrow}>
    <div className="wiring-toolbar"><WiringPrintButton label={c.print}/></div>
    <figure id="diagram-a" className="wiring-sheet">
      <figcaption className="wiring-sheet-header">
        <span className="wiring-brand">FITLINER</span><h2>{standalone.title}</h2><p>{standalone.caption}</p>
      </figcaption>
      {notice}
      <h3>{moduleTable.heading}</h3>
      <ConnectionGroup from={c.module} to={c.supply} wires={aWires.slice(0, 4)}/>
      <WireRows wires={aWires.slice(4)}/>
      <p className="wiring-note">{moduleTable.intro}</p>
      <div className="wiring-terminal-strip">
        <p>{c.terminals}</p>
        <div className="wiring-terminal-list">{['NO','NC','COM','+12V','GND','PUSH1','CONTROL+','CONTROL−'].map(t => <span key={t} className="wiring-terminal">{t}</span>)}</div>
      </div>
      <h3>{c.oneLock}</h3>
      <div className="wiring-lock-options">
        {lockTable.rows.map(([label, terminals, explanation], i) => (
          <div className="wiring-lock-option" key={label}>
            <h4>{label}</h4>
            <div className="wiring-lock-terminals">
              <span className="wiring-terminal">{terminals.split(' + ')[0]}</span>
              <span className="wiring-terminal">COM</span>
            </div>
            <div className="wiring-lock-leads" aria-hidden="true"><span/><span/></div>
            <LockPicture magnetic={i === 1}/>
            {i === 1 && <div className="wiring-lock-polarity"><span>+</span><span>−</span></div>}
            <p>{explanation}</p>
          </div>
        ))}
      </div>
      <p className="wiring-note">{lockTable.intro}</p>
      <p className="wiring-test">{guide.takeaways[3]}</p>
    </figure>
    <figure id="diagram-b" className="wiring-sheet">
      <figcaption className="wiring-sheet-header">
        <span className="wiring-brand">FITLINER</span><h2>{parallel.title}</h2><p>{parallel.caption}</p>
      </figcaption>
      {notice}
      <ConnectionGroup from={c.module} to={c.supply} wires={bWires.slice(0, 2)}/>
      <ConnectionGroup from={c.module} to={c.controller} wires={bWires.slice(2, 4)}/>
      <WireRows wires={bWires.slice(4)}/>
      <p className="wiring-note">{retrofitTable.intro}</p>
      <p className="wiring-test">{c.unchanged}</p>
      <p className="wiring-note">{guide.takeaways[2]}</p>
      <p className="wiring-test">{guide.takeaways[3]}</p>
    </figure>
  </section>;
}
