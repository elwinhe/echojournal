export function scoreTherapist(u: any, t: any) {
    const bool = (a?: boolean, b?: boolean) => a===undefined||b===undefined ? 0 : (a===b ? 1:0);
    const overlap = (a: string[] = [], b: string[] = []) => {
      const s = new Set(a.map(x=>x.toLowerCase())); let c=0; for (const x of b) if (s.has(x.toLowerCase())) c++; 
      return a.length + b.length ? c / Math.sqrt((a.length||1)*(b.length||1)) : 0;
    };
    const avail = (u?: string, v?: string) => (!u||!v) ? 0 : (u.toLowerCase().includes(v.toLowerCase()) || v.toLowerCase().includes(u.toLowerCase())) ? 1 : 0;
    const budg = (u?: string, v?: string) => (!u||!v) ? 0 : u===v ? 1 : 0;
  
    const w = { concerns:0.45, style:0.25, logistics:0.2, budget:0.1 };
    const sConcerns = overlap(u.concerns, t.concerns);
    const sStyle = 0.6*bool(u?.style?.structured, t.style.structured) + 0.4*bool(u?.style?.coachingTone, t.style.coachingTone);
    const sLog   = avail(u.availability, t.availability);
    const sBud   = budg(u.budget, t.budget);
    const total  = w.concerns*sConcerns + w.style*sStyle + w.logistics*sLog + w.budget*sBud;
    const reasons: string[] = [];
    if (sConcerns>0) reasons.push("concern overlap");
    if (sStyle>=0.8) reasons.push("style match (structured/coaching)"); else if (sStyle>0) reasons.push("partial style match");
    if (sLog>0) reasons.push("availability fit"); if (sBud>0) reasons.push("budget fit");
    return { score: Number(total.toFixed(3)), reasons };
  }
  