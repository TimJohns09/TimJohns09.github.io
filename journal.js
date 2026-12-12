const pages=[0,28,6,9,10,8,16,0];
const summaries=[
  "A controlled lab study of network censorship and its impact on access to Tor.",
  "What happens to Bitcoin when quantum computers can break today’s signatures? The answer depends as much on who sets the standards as on the mathematics.",
  "A single hash can stand in for thousands of transactions. Follow the branches of a Merkle tree to see how that proof works.",
  "An experiment in running Bitcoin, Monero and a Tor Snowflake proxy together on a small, inexpensive computer.",
  "A research paper on the relationship between associative memory, distributed representations and malware analysis.",
  "An examination of how interface design and political symbolism intersect in an encryption tool.",
  "A study of a controversial pseudorandom number generator and the trust placed in cryptographic standards.",
  "A classroom study of DNS integrity and the consequences of an untrusted network."
];
const stories=[
  {id:1, title:'Bitcoin’s <em>Quantum</em> Divide',deck:'How quantum computing could reshape Bitcoin’s security and who gets to decide what comes next.'},
  {id:2, title:'Understanding <em>Merkle</em> Roots',deck:'How one small hash can prove a transaction belongs to a much larger ledger.'},
  {id:3, title:'Building a <em>privacy</em> node',deck:'What it takes to run Bitcoin, Monero and Tor on a $264 machine.'}
];
const book=$('#reader'), globe=$('.globe-stage'), printButton=$('.screenprint'), switcher=$('.globe-switch');
const globeIcon=switcher.innerHTML;
let storyIndex=0;
function switchScreen(isGlobe){
  globe.hidden=!isGlobe;
  printButton.hidden=isGlobe;
  switcher.innerHTML=isGlobe?ICONS.file:globeIcon;
  switcher.title=isGlobe?'Show cover art':'Show globe';
  switcher.setAttribute('aria-label',switcher.title);
}
switcher.onclick=()=>switchScreen(globe.hidden);
$('.globe-zoom').addEventListener('click',e=>{if(e.target.closest('button'))switchScreen(true)},true);
function feature(n){
  storyIndex=(n+stories.length)%stories.length;
  let st=stories[storyIndex],e=entries[st.id];
  $('#heroTitle').innerHTML=st.title;
  $('#heroTitle').dataset.id=st.id;
  $('#deck').textContent=st.deck;
  $('#featureDate').textContent=e.date;
  $('.pages-no b').textContent='0'+(storyIndex+1);
  printButton.innerHTML=art(st.id,true);
  printButton.setAttribute('aria-label','Open cover for '+e.title);
  $('.read-story').setAttribute('aria-label','Read paper: '+e.title);
  switchScreen(false);
}
$('#prev').onclick=()=>feature(storyIndex-1);
$('#next').onclick=()=>feature(storyIndex+1);
$('#readStory').onclick=printButton.onclick=()=>openArchiveEntry(stories[storyIndex].id);
$('.engraving').innerHTML=engraving();
feature(0);

function renderPapers(){
  const list=$('#articleList');
  if(!list.children.length){
    for(const i of entries.keys()){
      const entry=entries[i], row=document.createElement('button');
      row.className='journal-entry';
      row.dataset.i=i;
      row.setAttribute('aria-haspopup','dialog');
      row.innerHTML='<span class="thumb">'+art(i)+'</span><span class="entry-topic">'+entry.tags.map(tag=>tag==='AI/ML'?tag:tag.toLowerCase()).join(' · ')+'</span><strong>'+escapeHtml(entry.title)+'</strong><span class="entry-date">'+entry.date+'</span><span class="entry-type">'+(pages[i]?'PDF · '+pages[i]+' pp.':'Code')+'</span><span class="entry-symbol">'+(pages[i]?ICONS.file:'&lt;/&gt;')+'</span>';
      row.onclick=()=>openArchiveEntry(i);
      list.appendChild(row);
    }
  }
  let count=0;
  for(const row of list.children){row.hidden=!entryMatches(entries[row.dataset.i]);if(!row.hidden)count++}
  $('#reportCount').textContent='('+count+')';
  $('#emptyState').hidden=count!==0;
}
function clearFilter(){
  state.search=$('#searchInput').value='';
  state.filter='ALL';renderFilters();renderPapers();
}
$('#emptyState button').onclick=()=>{clearFilter();$('#searchInput').focus()};
function openArchiveEntry(i){
  const entry=entries[i];
  if(!entry)return;
  $('.reader-art').innerHTML=art(i);
  $('#reader-info').textContent=entry.tags.join(' · ')+'   /   '+entry.date+(pages[i]?'   /   '+pages[i]+' pages':'');
  $('#reader-title').textContent=entry.title;
  $('#abstract').textContent=summaries[i];
  const actions=$('#reader-actions'); actions.replaceChildren();
  const link=document.createElement('a');
  link.target='_blank';link.rel='noopener noreferrer';
  link.href=entry.url;
  link.className='read-story';
  link.innerHTML=ICONS.file+(pages[i]?'Open PDF':'Open source file');
  const note=document.createElement('small');note.textContent='Opens in a new tab';
  actions.append(link,note);
  if (entry.kind === 'code') {
    const notes = document.createElement('details');
    const label = document.createElement('summary');
    label.textContent = 'Read project notes';
    const description = document.createElement('p');
    description.textContent = entry.desc;
    notes.append(label,description);
    actions.append(notes);
  }
  if(!book.open)book.showModal();book.scrollTop=0;
}
$('#close-reader').onclick=()=>book.close();
book.addEventListener('click',e=>{if(e.target===book)book.close()});
const menu=$('#compact-nav'),opener=$('.menu-opener');
function openMenu(show){
  menu.hidden=!show;
  opener.setAttribute('aria-expanded',String(show));
  opener.setAttribute('aria-label',show?'Close navigation':'Open navigation');
}
opener.onclick=()=>openMenu(menu.hidden);
document.addEventListener('click',e=>{if(!opener.contains(e.target))openMenu(false)},true);
function findPaper(){
  openMenu(false);
  $('#reports').scrollIntoView({block:'start'});
  $('#searchInput').focus({preventScroll:true});
}
$('.quick-find').onclick=findPaper;
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!menu.hidden){openMenu(false);opener.focus()}
  if(e.key==='/'&&!document.querySelector('dialog[open]')&&!e.target.closest('textarea,input,[contenteditable]')&&!e.metaKey&&!e.ctrlKey){e.preventDefault();findPaper()}
});
renderPapers();
openLinkedPost();
