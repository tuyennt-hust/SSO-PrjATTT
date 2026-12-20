import { useState, type CSSProperties } from 'react';
import { Records, type BusinessView } from '@hust-sso/ui';

const tiers={PUBLIC_CATALOG:'Mọi tài khoản',TEACHING_RESOURCE:'Giảng viên và quản trị viên',RESTRICTED_LAB:'Quản trị viên'};
type Book={id:string;title:string;authors:string;publisherYear:string;year:string;courseCode:string;language:string;
  subject:string;description:string;accessTier:keyof typeof tiers;course?:{classCode:string;semester:string;syntheticInstructor:string;credits:number;titleVi:string}};
const clean=(text:string)=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').trim();
const initial={query:'',subject:'',language:'',year:'',sort:'default'};
function Cover({book}:{book:Book}) {
  const n=[...book.id].reduce((v,c)=>v+c.charCodeAt(0),0);
  const color=['#31527b','#743448','#24565b','#655038','#483e68'][n%5];
  return <div className="cover" style={{'--cover':color} as CSSProperties} aria-hidden="true">
    <svg viewBox="0 0 120 120" fill="none" stroke="#ffdfac" strokeWidth="1.6">
      <g transform={'rotate('+n%80+' 60 60)'}>{[12,20,28,36,44,52].map(r=>n%2?
        <circle key={r} cx="60" cy="60" r={r}/>:<rect key={r} x={60-r} y={60-r} width={2*r} height={2*r}/>)}</g>
      <path d="M8 96 70 18l40 64H8" stroke="white"/>
    </svg><b>{book.courseCode}</b></div>;
}

function Catalog({rows,report,user}:BusinessView&{rows:Book[]}) {
  const [filters,set]=useState(initial);
  const [page,go]=useState(0);
  const [grid,view]=useState(true);
  const [book,choose]=useState<Book>();
  const [open,read]=useState(false);
  const change=(patch:Partial<typeof filters>)=>{set({...filters,...patch});go(0)};
  const fields=['subject','language','year'] as const;
  const labels={subject:'Chủ đề',language:'Ngôn ngữ',year:'Năm xuất bản'};
  const results=rows.filter(b=>fields.every(k=>!filters[k]||filters[k]===b[k])&&
    clean([b.title,b.authors,b.courseCode].join(' ')).includes(clean(filters.query)));
  if(filters.sort==='title')results.sort((a,b)=>a.title.localeCompare(b.title,'vi'));
  if(filters.sort==='year')results.sort((a,b)=>b.year.localeCompare(a.year));
  const pages=Math.ceil(results.length/9);
  if(book){
    const allowed=book.accessTier==='PUBLIC_CATALOG'||user.role==='ADMIN'||(book.accessTier==='TEACHING_RESOURCE'&&user.role==='TEACHER');
    return <><div className="tools"><button onClick={()=>{choose(undefined);read(false);requestAnimationFrame(()=>document.getElementById('book-'+book.id)?.focus())}}>← Trở về danh mục</button></div>
      <div className="panel"><h2 id="book-title" tabIndex={-1}>{book.title}</h2><p>{book.authors} · {book.publisherYear}</p>
        <p>{book.language} · {book.subject}</p><p>{book.description}</p>
        <p>Học phần liên quan: {book.courseCode||'Liên ngành'} {book.course&&<>{book.course.titleVi} · {book.course.credits} tín chỉ · Lớp {book.course.classCode} · {book.course.semester} · {book.course.syntheticInstructor}</>}</p>
        <p>Quyền đọc: {tiers[book.accessTier]}</p>
        {allowed?<button className="primary" onClick={()=>read(!open)}>{open?'Đóng bài đọc':'Mở bài đọc'}</button>:<strong>Tài khoản của bạn không có quyền đọc tài liệu này.</strong>}
        {allowed&&open&&<Records<{summary:string}> path={'/api/resources/'+encodeURIComponent(book.id)} report={report}>
          {detail=><article className="reading"><h3>Phiếu học tập</h3>{detail.summary}</article>}</Records>}
      </div></>;
  }
  return <>
    <div className="panel"><div className="tools">
      <input type="search" aria-label="Tìm tài liệu" value={filters.query} placeholder="Tên sách, tác giả, mã học phần" onChange={e=>change({query:e.target.value})}/>
      {fields.map(k=><select key={k} value={filters[k]} aria-label={labels[k]} onChange={e=>change({[k]:e.target.value})}>
        <option value="">{labels[k]}</option>
        {[...new Set(rows.map(b=>b[k]).filter(Boolean))].sort().map(x=><option key={x}>{x}</option>)}</select>)}
      <button onClick={()=>change(initial)}>Xóa bộ lọc</button></div>
      <div className="row"><strong role="status">{results.length} tài liệu</strong>
        <select aria-label="Sắp xếp" value={filters.sort} onChange={e=>change({sort:e.target.value})}>
          <option value="default">Mặc định</option><option value="title">Tên A–Z</option><option value="year">Năm mới nhất</option></select>
        <div><button aria-pressed={grid} onClick={()=>view(true)}>Lưới</button> <button aria-pressed={!grid} onClick={()=>view(false)}>Danh sách</button></div></div>
    </div>
    {!results.length&&<p>Không tìm thấy tài liệu. Hãy thay đổi từ khóa hoặc xóa bộ lọc.</p>}
    <div className={grid?'grid':'book-list'}>{results.slice(page*9,page*9+9).map(b=><article className="panel" key={b.id}>
      <Cover book={b}/><div><small>{b.subject} · {b.language} {b.year}</small>
        <h3>{b.title}</h3><p>{b.authors}</p><span className="tag">{tiers[b.accessTier]}</span></div>
      <button id={'book-'+b.id} aria-label={'Xem chi tiết '+b.title} className="primary" onClick={()=>{choose(b);window.scrollTo(0,0);requestAnimationFrame(()=>document.getElementById('book-title')?.focus())}}>Xem chi tiết</button>
    </article>)}</div>
    {pages>1&&<div className="tools"><button disabled={!page} onClick={()=>{go(page-1);window.scrollTo(0,0)}}>Trang trước</button>
      <span>Trang {page+1} / {pages}</span><button disabled={page+1>=pages} onClick={()=>{go(page+1);window.scrollTo(0,0)}}>Trang sau</button></div>}
  </>;
}
export function Workspace(view:BusinessView) {
  return <Records<Book[]> path="/api/books" report={view.report}>
    {books=><Catalog key={view.tab} {...view} rows={books.filter(b=>view.tab==='catalog'||(view.tab==='collections')===(b.accessTier==='PUBLIC_CATALOG'))}/>}
  </Records>;
}
