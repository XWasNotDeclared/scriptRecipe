const API_LOGIN = "http://localhost:8080/auth/login";
const API_RECIPE = "http://localhost:8080/api/recipes";
const API_UPLOAD = "http://localhost:8080/api/upload";

let recipesData = [];
const mediaMap = new Map();
let hldV_URL = "";    
let hldI_File = null; 

// --- DRAGGABLE LOG ---
const logWin = document.getElementById("log-window");
const logHeader = document.getElementById("log-header");
let isDragging = false;

if (logHeader) {
    logHeader.onmousedown = (e) => {
        isDragging = true;
        let offsetX = e.clientX - logWin.offsetLeft;
        let offsetY = e.clientY - logWin.offsetTop;
        document.onmousemove = (e) => {
            if (!isDragging) return;
            logWin.style.left = (e.clientX - offsetX) + "px";
            logWin.style.top = (e.clientY - offsetY) + "px";
            logWin.style.bottom = "auto"; logWin.style.right = "auto";
        };
        document.onmouseup = () => isDragging = false;
    };
}

function toggleLog() {
    const body = document.getElementById("log-body");
    const btn = document.getElementById("log-min-btn");
    body.classList.toggle("minimized");
    btn.innerText = body.classList.contains("minimized") ? "▢" : "_";
}

// --- AUTH ---
async function handleLogin() {
    const email = document.getElementById('login-email').value;
    const pass = document.getElementById('login-pass').value;
    try {
        const res = await fetch(API_LOGIN, {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ email: email, password: pass })
        });
        const json = await res.json();
        if(json.status === 200) {
            document.getElementById('jwtToken').value = json.data.accessToken;
            addLog("System Access Granted.", "gold");
        }
    } catch(e) { addLog("Auth Failure.", "danger"); }
}

// --- MEDIA ---
function previewMedia(input, pId, hintId) {
    const f = input.files[0];
    const p = document.getElementById(pId);
    const h = document.getElementById(hintId);
    if(f) { 
        p.src = URL.createObjectURL(f); p.style.display = 'block'; 
        if(h) h.style.display = 'none';
        if(pId === 'global-i-p') hldI_File = f;
    }
}

async function uploadGlobalMedia(type) {
    const f = document.getElementById('customHolderVid').files[0];
    const token = document.getElementById('jwtToken').value;
    if(!f || !token) return alert("Select Video & Login!");

    addLog(`Uploading Global Video...`);
    const fd = new FormData(); fd.append("file", f);
    try {
        const res = await fetch(`${API_UPLOAD}/video`, {
            method: "POST", headers: {"Authorization": `Bearer ${token}`}, body: fd
        });
        const result = await res.json();
        hldV_URL = result.data;
        document.getElementById('be-vid-path').innerText = `BE: ${hldV_URL.substring(0,25)}...`;
        addLog("Global Video Holder Online.", "gold");
    } catch (e) { addLog("Upload Failed.", "danger"); }
}

// --- RENDER ---
document.getElementById('loadBtn').onclick = async () => {
    const res = await fetch('recipes.json');
    recipesData = await res.json();
    const list = document.getElementById('recipeList');
    list.innerHTML = '';
    
    recipesData.forEach((recipe, idx) => {
        const tID = recipe.tempID;
        const block = document.createElement('div');
        block.className = 'recipe-block';
        block.id = `block-${idx}`;
        block.innerHTML = `
            <div style="display:flex; justify:space-between; margin-bottom:15px">
                <div><span class="gold-label">ID #${tID}</span><h2>${recipe.title}</h2></div>
                <button class="btn-primary" style="padding:5px 15px" onclick="publishRecipe(${idx}, this)">PUBLISH</button>
            </div>
            <div class="content-grid">
                <div style="font-size:11px; opacity:0.6">${recipe.description}</div>
                <div class="media-grid">
                    ${mediaSlot(tID, 'img')}
                    ${mediaSlot(tID, 'vid')}
                </div>
            </div>
            <div class="steps-scroll">${recipe.steps.map(s => stepSlot(tID, s)).join('')}</div>
        `;
        list.appendChild(block);
    });
    addLog("Archive Synced.");
};

function mediaSlot(tID, type) {
    const key = `${type}_${tID}`;
    const errAction = type === 'img' ? `handleImgError('${key}','${tID}')` : `stSet('${key}','NONE')`;
    return `
        <div class="media-box">
            <span id="badge-${key}" class="badge">SCAN</span>
            <div class="v-wrap">
                ${type==='img' ? `<img id="p-${key}" src="media/recipe_image/${tID}.jpeg" onload="stSet('${key}','LOCAL')" onerror="${errAction}">` : 
                                `<video id="p-${key}" src="media/video/${tID}.mp4" controls oncanplay="stSet('${key}','LOCAL')" onerror="stSet('${key}','NONE')"></video>`}
            </div>
            <div style="display:flex; gap:2px; margin-top:5px">
                <button class="btn-sm" onclick="triggerIn('${key}')">C</button>
                <button class="btn-sm" onclick="applyHld('${type}','${tID}')">H</button>
                <button class="btn-sm" onclick="clearM('${key}', ${type==='img'})">D</button>
            </div>
        </div>
    `;
}

function handleImgError(key, tID) {
    if (hldI_File) { applyHld('img', tID, false); addLog(`Fixing #${tID} w/ Holder.`); } 
    else { stSet(key, 'NONE'); }
}

function stepSlot(tID, step) {
    const key = `step_${tID}_${step.stepNumber}`;
    return `
        <div class="step-card">
            <div class="v-wrap" style="height:60px">
                <span id="badge-${key}" class="badge"></span>
                <img id="p-${key}" src="media/step_image/${tID}_${step.stepNumber}.jpeg" onload="stSet('${key}','LOCAL')" onerror="stSet('${key}','NONE')">
            </div>
            <div style="display:flex; gap:2px; margin-top:5px">
                <button class="btn-sm" onclick="triggerIn('${key}')">C</button>
                <button class="btn-sm" onclick="applyHld('img','${tID}_${step.stepNumber}',true)">H</button>
                <button class="btn-sm" onclick="clearM('${key}', false)">D</button>
            </div>
        </div>
    `;
}

// --- LOGIC ---
function stSet(key, st) {
    const b = document.getElementById(`badge-${key}`);
    if(!b) return;
    b.innerText = st;
    b.className = `badge ${st==='LOCAL'?'b-local':(st==='HOLDER'?'b-hld':'b-none')}`;
    if (!mediaMap.has(key)) mediaMap.set(key, {});
    mediaMap.get(key).status = st;
}

function applyHld(type, tID, isStep=false) {
    const key = isStep ? `step_${tID}` : `${type}_${tID}`;
    const el = document.getElementById(`p-${key}`);
    if(type === 'vid') {
        if(!hldV_URL) return alert("Upload Video Holder!");
        el.src = hldV_URL; mediaMap.get(key).url = hldV_URL;
    } else {
        if(!hldI_File) return alert("Select Image Holder!");
        el.src = URL.createObjectURL(hldI_File); mediaMap.get(key).file = hldI_File;
    }
    el.style.display = 'block'; stSet(key, 'HOLDER');
}

function clearM(key, isMain) {
    if(isMain && hldI_File) applyHld('img', key.split('_')[1], false);
    else { document.getElementById(`p-${key}`).style.display='none'; stSet(key, 'NONE'); }
}

function triggerIn(key) {
    const i = document.createElement('input'); i.type='file';
    i.onchange = e => {
        const f = e.target.files[0]; const el = document.getElementById(`p-${key}`);
        el.src = URL.createObjectURL(f); el.style.display='block';
        stSet(key, 'MANUAL'); if(!mediaMap.has(key)) mediaMap.set(key,{}); mediaMap.get(key).file = f;
    };
    i.click();
}

// --- PUBLISH ALL ---
document.getElementById('publishAllBtn').onclick = async () => {
    const btns = document.querySelectorAll('.recipe-block .btn-primary');
    addLog(`STARTING BULK PUBLISH: ${btns.length} ITEMS`, "gold");
    for(let i=0; i<btns.length; i++) {
        await publishRecipe(i, btns[i]);
    }
    addLog("BULK PROCESS COMPLETE.", "gold");
};

async function publishRecipe(idx, btn) {
    const recipe = recipesData[idx]; const tID = recipe.tempID;
    const token = document.getElementById('jwtToken').value;
    const block = document.getElementById(`block-${idx}`);
    if(!token) return alert("Token Required");

    btn.innerText = "..."; btn.style.opacity = "0.5";
    try {
        const fd = new FormData();
        ['title','description','servings','prepTime','cookTime','difficulty','scope'].forEach(k => fd.append(k, recipe[k]));

        // Video
        let vUrl = ""; const vInfo = mediaMap.get(`vid_${tID}`);
        if(vInfo?.status === 'HOLDER') vUrl = vInfo.url;
        else if(vInfo?.status !== 'NONE') {
            const f = vInfo?.file || await getFile(`media/video/${tID}.mp4`);
            if(f) vUrl = await uploadF(f, token, 'video');
        }
        fd.append("videoUrl", vUrl);

        // Image Main
        const iInfo = mediaMap.get(`img_${tID}`);
        let imgFile = iInfo?.file || await getFile(`media/recipe_image/${tID}.jpeg`) || hldI_File;
        if(imgFile) fd.append("image", imgFile);

        // Ingredients
        recipe.recipeIngredients.forEach((ing, i) => {
            fd.append(`recipeIngredients[${i}].rawName`, ing.rawName);
            fd.append(`recipeIngredients[${i}].quantity`, ing.quantity);
            fd.append(`recipeIngredients[${i}].unit`, ing.unit);
            fd.append(`recipeIngredients[${i}].displayOrder`, i);
        });

        // Steps
        for(let i=0; i<recipe.steps.length; i++) {
            const sKey = `step_${tID}_${recipe.steps[i].stepNumber}`;
            fd.append(`steps[${i}].stepNumber`, recipe.steps[i].stepNumber);
            fd.append(`steps[${i}].description`, recipe.steps[i].description);
            const sInfo = mediaMap.get(sKey);
            let sImg = sInfo?.file || await getFile(`media/step_image/${tID}_${recipe.steps[i].stepNumber}.jpeg`);
            if(sInfo?.status === 'HOLDER') sImg = hldI_File;
            if(sImg) fd.append(`steps[${i}].images`, sImg);
        }

        const res = await fetch(API_RECIPE, { method: "POST", headers: {"Authorization": `Bearer ${token}`}, body: fd });
        if(res.ok) {
            block.classList.add('success-border');
            if(!block.querySelector('.success-tag')) {
                const tag = document.createElement('div'); tag.className = 'success-tag';
                tag.innerText = '✓ PUBLISHED'; block.appendChild(tag);
            }
            btn.innerText = "AGAIN"; addLog(`Published #${tID}`, "gold");
        } else { throw new Error(); }
    } catch (e) { addLog(`Error #${tID}`, "danger"); btn.innerText = "RETRY"; }
    finally { btn.style.opacity = "1"; }
}

async function uploadF(f, token, type) {
    const fd = new FormData(); fd.append("file", f);
    const res = await fetch(`${API_UPLOAD}/${type}`, { method: "POST", headers: {"Authorization": `Bearer ${token}`}, body: fd });
    const j = await res.json(); return j.data;
}

async function getFile(url) {
    try { 
        const r = await fetch(url); if(!r.ok) return null;
        const b = await r.blob(); return new File([b], "f.ext", {type: b.type});
    } catch { return null; }
}

function addLog(msg, color="") {
    const out = document.getElementById('logOutput');
    const d = document.createElement('div');
    if(color==='gold') d.style.color = "var(--gold)";
    if(color==='danger') d.style.color = "#ff4d4d";
    d.innerText = `[${new Date().toLocaleTimeString()}] ${msg}`;
    out.prepend(d);
}