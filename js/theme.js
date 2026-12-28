
try{var _m=localStorage.getItem('ksb_theme')||'dark';
var _d=_m==='dark'||(_m==='auto'&&window.matchMedia('(prefers-color-scheme: dark)').matches);
document.documentElement.dataset.theme=_d?'dark':'light';
var _f=parseFloat(localStorage.getItem('ksb_fs'));if(_f)document.documentElement.style.setProperty('--fs',_f);}catch(e){document.documentElement.dataset.theme='light'}
