import {read} from './database.js';
const {news}=await read('edits');
for(const item of news.sort((a,b)=>b.date.localeCompare(a.date))){
 const box=document.createElement('article');
 box.className='news-card';
 box.style.padding='18px';
 for(const [tag,text] of [['small',item.date],['h2',item.title],['p',item.body]]){
  const el=document.createElement(tag);
  el.textContent=text;
  el.style.whiteSpace='pre-line';
  box.append(el);
 }
 document.querySelector('#updates').append(box);
}
