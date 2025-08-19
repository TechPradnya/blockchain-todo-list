/* Simple To-Do app with localStorage (beginner-friendly comments) */
const $ = id => document.getElementById(id);
const STORAGE_KEY = 'bc_todo_tasks_v1';

// load tasks from localStorage or return empty array
function loadTasks(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  }catch(e){console.error('Could not load tasks',e); return []}
}

function saveTasks(tasks){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// default sample tasks to help beginners
const SAMPLE = [
  {id:genId(),title:"Read 'Solidity by Example' intro",category:'Learning',note:'Focus on contract structure',due:'',done:false},
  {id:genId(),title:'Write simple Storage contract in Remix',category:'Practice',note:'Deploy to JavaScript VM',due:'',done:false},
  {id:genId(),title:'Explore Sepolia testnet faucets',category:'Research',note:'Find a reliable faucet',due:'',done:false},
  {id:genId(),title:'Create GitHub repo for project',category:'Project',note:'Add README & plan',due:'',done:false}
];

function genId(){return 't_'+Math.random().toString(36).slice(2,9)}

// helper: normalize imported task objects to our shape
function normalizeTask(obj){
  if(typeof obj !== 'object' || obj === null) obj = {};
  const title = (obj.title || obj.name || '').toString();
  const category = (obj.category || obj.cat || 'Learning').toString();
  const note = (obj.note || obj.notes || obj.description || '').toString();
  const due = (obj.due || obj.dueDate || '').toString();
  const done = (obj.done === true || obj.done === 'true' || obj.status === 'completed' || obj.status === 'done' || obj.completed === true || obj.completed === 'true') ? true : false;
  return { id: obj.id || genId(), title, category, note, due, done };
}

// render tasks into the page using current filters
function render(){
  const list = loadTasks();
  const q = $('search').value.trim().toLowerCase();
  const cat = $('filterCat').value;
  const status = $('filterStatus').value;

  const filtered = list.filter(t=>{
    if(cat!=='all' && t.category!==cat) return false;
    if(status==='active' && t.done) return false;
    if(status==='done' && !t.done) return false;
    if(q){
      return (t.title||'').toLowerCase().includes(q) || (t.note||'').toLowerCase().includes(q);
    }
    return true;
  });

  const container = $('taskList');
  container.innerHTML = '';
  if(filtered.length===0){
    container.innerHTML = '<div class="empty">No tasks match — try adding one or load sample tasks.</div>';
    return;
  }

  filtered.forEach(task=>{
    const el = document.createElement('div'); el.className='task';

    const cb = document.createElement('input'); cb.type='checkbox'; cb.checked = !!task.done;
    cb.addEventListener('change', ()=>{ toggleDone(task.id); });

    const meta = document.createElement('div'); meta.className='meta';
    const h3 = document.createElement('h3'); h3.textContent = task.title || '(no title)';
    const p = document.createElement('p'); p.textContent = (task.note?task.note+' — ':'') + (task.due?('Due: '+task.due):'');
    meta.appendChild(h3); meta.appendChild(p);

    const tags = document.createElement('div'); tags.className='tags';
    const tag = document.createElement('div'); tag.className='tag'; tag.textContent=task.category || 'General';
    tags.appendChild(tag);

    // edit & delete buttons
    const edit = document.createElement('button'); edit.className='ghost'; edit.textContent='Edit';
    edit.addEventListener('click', ()=> startEdit(task.id));
    const del = document.createElement('button'); del.className='ghost'; del.textContent='Delete';
    del.addEventListener('click', ()=> deleteTask(task.id));

    // assemble
    el.appendChild(cb); el.appendChild(meta); el.appendChild(tags); el.appendChild(edit); el.appendChild(del);
    container.appendChild(el);
  });
}

// add a task from form
function addTask(){
  const title = $('title').value.trim();
  if(!title){ alert('Please enter a task title.'); return; }
  const note = $('note').value.trim();
  const category = $('category').value;
  const due = $('due').value || '';
  const tasks = loadTasks();
  tasks.unshift({id:genId(),title,category,note,due,done:false});
  saveTasks(tasks);
  clearForm(); render();
}

function clearForm(){ $('title').value=''; $('note').value=''; $('due').value=''; $('category').selectedIndex=0; }

function toggleDone(id){
  const tasks = loadTasks();
  const t = tasks.find(x=>x.id===id); if(!t) return;
  t.done = !t.done; saveTasks(tasks); render();
}

function deleteTask(id){
  if(!confirm('Delete this task?')) return;
  let tasks = loadTasks(); tasks = tasks.filter(t=>t.id!==id); saveTasks(tasks); render();
}

function startEdit(id){
  const tasks = loadTasks(); const t = tasks.find(x=>x.id===id); if(!t) return;
  $('title').value = t.title; $('note').value = t.note; $('due').value = t.due; $('category').value = t.category;
  tasks.splice(tasks.indexOf(t),1); saveTasks(tasks); render();
  window.scrollTo({top:0,behavior:'smooth'});
}

function deleteAll(){ if(!confirm('Clear ALL tasks? This cannot be undone.')) return; localStorage.removeItem(STORAGE_KEY); render(); }
function clearCompleted(){ let tasks = loadTasks(); tasks = tasks.filter(t=>!t.done); saveTasks(tasks); render(); }
function loadSample(){
  const tasks = loadTasks();
  SAMPLE.forEach(s=>{ if(!tasks.some(t=>t.title===s.title)) tasks.push(s); });
  saveTasks(tasks); render();
}

function exportJson(){
  const tasks = loadTasks(); const blob = new Blob([JSON.stringify(tasks, null, 2)],{type:'application/json'});
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download='bc-tasks.json'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

// IMPORT
function handleImportFile(ev){
  const file = ev.target.files && ev.target.files[0];
  if(!file){ return; }
  const reader = new FileReader();
  reader.onload = function(e){
    try{
      const parsed = JSON.parse(e.target.result);
      if(!Array.isArray(parsed)){ alert('Invalid file: expected an array of tasks.'); return; }
      const imported = parsed.map(normalizeTask);
      const replace = confirm('Do you want to REPLACE all existing tasks with the imported file? (OK = Replace, Cancel = Merge)');
      if(replace){
        saveTasks(imported);
      } else {
        const existing = loadTasks();
        const merged = existing.slice();
        imported.forEach(it=>{
          const idx = merged.findIndex(t => t.id && t.id === it.id);
          if(idx !== -1){ merged[idx] = it; }
          else {
            const dup = merged.some(t => (t.title || '').trim() === (it.title || '').trim() && (t.category || '') === (it.category || ''));
            if(!dup) merged.push(it);
          }
        });
        saveTasks(merged);
      }
      ev.target.value = '';
      render();
      alert('Import successful.');
    }catch(err){
      alert('Failed to import JSON: ' + (err && err.message ? err.message : err));
    }
  };
  reader.readAsText(file);
}

// wire up
document.addEventListener('DOMContentLoaded', ()=>{
  $('addBtn').addEventListener('click', addTask);
  $('clearAll').addEventListener('click', deleteAll);
  $('loadSample').addEventListener('click', loadSample);
  $('clearCompleted').addEventListener('click', clearCompleted);
  $('exportJson').addEventListener('click', exportJson);
  $('importJson').addEventListener('click', ()=> $('importFile').click());
  $('importFile').addEventListener('change', handleImportFile);
  $('search').addEventListener('input', render);
  $('filterCat').addEventListener('change', render);
  $('filterStatus').addEventListener('change', render);

  if(loadTasks().length===0){ saveTasks(SAMPLE.slice()); }
  render();
});
