const cream = '#fff2d6';
const gold = '#efb776';
const shade = '#142c43';
const sage = '#89b5ae';

function Campus() {
  return <>
    <path fill={sage} d="M25 207V126h81V98h91v109zm245 0V87h68v43h82v77Z"/>
    <path fill={cream} d="M65 210V126l150-37v121zm150 0V89l167 37v84z"/>
    <path fill="#cb855d" d="M215 89l167 37v84H215z"/>
    {[0,1,2].map(row => <g key={row} transform={`translate(0 ${row*25})`}>
      <path fill={shade} d="M72 133h302v17H72z"/>
      {Array.from({length:16}, (_,i) =>
        <rect key={i} x={77+19*i} y="133" width="5" height="17" fill={i<8?cream:gold}/>)}
    </g>)}
    <path fill={cream} d="M162 85h112v122H162z"/>
    <path fill={shade} d="M177 207v-64a41 41 0 0 1 82 0v64z"/>
    <path fill={sage} d="M192 207v-64a26 26 0 0 1 52 0v64z"/>
    <path stroke={cream} strokeWidth="3" d="M218 116v91m-27-62h54"/>
    {[32,91,352,415].map((x,i)=><g key={x} transform={`translate(${x} 0)`}>
      <ellipse cy="151" rx="25" ry={i%2?44:57} fill={i%2?sage:'#467c7e'}/>
      <path stroke={shade} strokeWidth="4" d="M0 133v78m0-44-13-15m13 29 15-17"/>
    </g>)}
    <path fill={gold} d="M167 207h102l49 28H120Z"/>
    <path stroke={shade} strokeWidth="3" d="M150 217h135m-150 9h165"/>
  </>;
}

function ReadingRoom({ library }: {library: boolean}) {
  return <>
    {library ? <>
      {[0,1,2].map(row=><g key={row} transform={`translate(0 ${row*50})`}>
        {Array.from({length:20},(_,i)=><g key={i} transform={`translate(${80+i*15} 0)`}>
          <rect y={46+i%4*4} width="13" height={44-i%4*4} fill={[sage,cream,gold,'#bd7354',shade][(i+row)%5]}/>
          <path stroke="#35636a" strokeWidth="2" d="M0 79h13M0 83h13"/>
        </g>)}
        <rect x="64" y="89" width="332" height="6" fill={cream}/>
      </g>)}
      <path fill={shade} d="M83 221l42-62h207l47 62z"/>
      <path fill={cream} d="M90 214l38-62q55-18 100 11 47-29 101-11l38 62q-70-16-139 6-62-22-138-6"/>
      <path stroke="#b48b63" strokeWidth="3" fill="none" d="M228 163v55m-98-51q44-10 84 6m-92 7q47-11 92 6m-100 7q49-12 100 6m28-26q40-16 84-6m-84 19q45-17 92-6m-92 19q51-18 100-6"/>
      <path fill="#b64336" d="m275 195 15-3 12 44-10-6-6 9Z"/>
    </> : <>
      <rect x="105" y="59" width="260" height="144" rx="8" fill={shade}/>
      <path fill={cream} d="M116 70h238v121H116z"/>
      <path fill="currentColor" d="M128 83h125v95H128z"/>
      <circle cx="191" cy="130" r="26" fill={gold}/>
      <path fill={shade} d="M185 117v26l19-13z"/>
      <path stroke="#497674" strokeWidth="6" d="M268 96h71m-71 17h54m-54 17h70m-70 17h32"/>
      <path fill="#aec8cc" d="M105 203h260l30 17H76z"/>
      <path fill={shade} d="M76 220h319v6H76z"/>
      {[0,1,2].map(i=><g key={i} transform={`translate(${325+i%2*11} ${168+i*18})`}>
        <rect width="93" height="18" rx="4" fill={[gold,sage,shade][i]}/>
        <rect x="7" y="4" width="86" height="10" fill={cream}/>
      </g>)}
    </>}
    <path stroke={shade} strokeWidth="7" fill="none" d="M15 212h90m-53 0V101l43-41"/>
    <path fill={gold} d="M65 94q38-75 82-3z"/>
    <path fill={cream} d="M70 94h73l33 102H30z" opacity=".18"/>
  </>;
}

export function PortalIllustration({ portal }: {portal: 'student-portal' | 'elearning' | 'digital-library'}) {
  return <svg className="entry-art" viewBox="0 0 450 250" aria-hidden="true">
    <circle cx="303" cy="82" r="66" fill={gold}/>
    <path fill={cream} opacity=".6" d="M5 72q23-17 47-11 32-38 76 0 35-8 59 11zm287 30q15-16 39-12 28-30 61 0 27-6 53 12z"/>
    <path fill="#112338" opacity=".65" d="M0 206h450v14H0z"/>
    {portal==='student-portal' ? <Campus/> : <ReadingRoom library={portal==='digital-library'}/>}
  </svg>;
}
