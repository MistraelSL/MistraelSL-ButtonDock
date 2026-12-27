/* Copyright (c) 2026 MistraelSL. All rights reserved. See LICENSE. */
import { activateButton, createParking, createPlacement, findButtons, pickButton } from './buttons.mjs';
import { mountDock, makeRow } from './ui.mjs?v=1.4.3';

const settingsKey = 'MistraelSL-ButtonDock';
const clamp = (n, max = 1) => Math.max(0, Math.min(max,n));
const validPoint = p => Number.isFinite(p?.x) && Number.isFinite(p?.y);
let destroy;

function start() {
    const {host,get,swatches,setColor,setPhone,setMetric} = mountDock();
    const abort = new AbortController();
    const {signal} = abort;
    const parking = createParking();
    const placement = createPlacement();
    const config = globalThis.SillyTavern?.getContext?.()?.extensionSettings?.[settingsKey] ?? {};
    const phone = matchMedia('(max-width: 700px), (pointer: coarse) and (max-width: 1100px) and (max-height: 540px)');
    const desktop = matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)');
    const position = validPoint(config.position) ? {...config.position} : {x:desktop.matches ? .98 : .02,y:.69};
    let auto = config.auto !== false;
    let color = typeof config.color==='string' && /^#[0-9a-f]{6}$/i.test(config.color) ? config.color.toLowerCase() : '';
    setColor(color);
    const manualNames = new Set(Array.isArray(config.manual) ? config.manual : []);
    const manualNodes = new Set();
    const outside = new Map();
    for (const point of Array.isArray(config.screen) ? config.screen : []) {
        if (typeof point?.id === 'string' && validPoint(point)) outside.set(point.id, {x:point.x,y:point.y});
    }
    const ids = new WeakMap();
    let serial = 0, entries = [], open = false, screen = false, picking = false;
    let drag, nativeDrag, timer, lastRender = '', picked, suppressClick = false;
    const orb = get('orb'), tray = get('tray'), ghost = get('ghost');
    const sheet = get('sheet');
    let phoneY = Number.isFinite(config.phoneY) ? clamp(config.phoneY) : .5;
    let minY = 0, travel = 0;
    function placeArrow() {
        setMetric('--msbd-arrow-y',Math.round(minY + travel * phoneY)+'px');
    }
    function measureArrow() {
        if (!phone.matches) return;
        const view = window.visualViewport;
        const start = view?.offsetTop || 0;
        const end = start + (view?.height || innerHeight);
        const top = Math.max(start,inset);
        let bottom = end;
        for (const form of [sendForm, formHolder]) {
            if (!form?.isConnected) continue;
            const rect = form.getBoundingClientRect();
            if (!rect.width || !rect.height || rect.top <= top || rect.top >= bottom) continue;
            const style = getComputedStyle(form);
            if (style.visibility === 'visible' && style.opacity !== '0') bottom = rect.top;
        }
        const height = Math.min(60, Math.max(0, bottom - top));
        const margin = Math.min(8, Math.max(0,(bottom - top - height) / 2));
        minY = top + margin;
        travel = Math.max(0, bottom - height - margin - minY);
        setMetric('--msbd-arrow-height',height+'px');
        placeArrow();
    }
    // A transformed or short page can turn fixed top/bottom offsets into a narrow strip.
    // The native top layer and explicit visual viewport size are independent of that page.
    function sizePhone() {
        if (!phone.matches) return;
        const view = window.visualViewport;
        setMetric('--msbd-vw',(view?.width || innerWidth)+'px');
        setMetric('--msbd-vh',(view?.height || innerHeight)+'px');
        measureArrow();
    }
    function syncSheet() {
        const mobileOpen = phone.matches && open;
        if (mobileOpen) {
            if (tray.parentNode !== sheet) sheet.append(tray);
            if (!sheet.open) {
                if (typeof sheet.showModal === 'function') sheet.showModal();
                else sheet.setAttribute('open','');
            }
        } else if (tray.parentNode === sheet) {
            if (sheet.open) sheet.close?.();
            sheet.removeAttribute('open');
            sheet.before(tray);
        }
    }
    sheet.addEventListener('cancel',event=>{event.preventDefault();setOpen(false);},{signal});
    window.visualViewport?.addEventListener('resize',sizePhone,{signal});
    window.visualViewport?.addEventListener('scroll',measureArrow,{signal});

    const list = get('list'), edge = get('edge'), mode = get('mode');
    let preferRail = config.layout === 'center';
    let tucked = preferRail && config.tucked === true;
    let rail = false;
    function syncEdge() {
        host.toggleAttribute('data-tucked', rail && tucked);
        tray.inert = rail && tucked;
        edge.hidden = !rail;
        edge.setAttribute('aria-expanded', String(!tucked));
        edge.title = tucked ? 'Показать ленту' : 'Спрятать ленту';
        edge.setAttribute('aria-label', edge.title);
    }
    function applyLayout(showPanel = false) {
        rail = desktop.matches && preferRail;
        host.toggleAttribute('data-rail',rail);
        mode.hidden = !desktop.matches;
        mode.title = rail ? 'Плавающая панель' : 'Лента справа';
        mode.setAttribute('aria-label',mode.title);
        syncEdge();
        setOpen(rail || showPanel);
    }
    // Фон и ряд настроек SillyTavern могут иметь разную высоту.
    let topBar, settingsBar, sendForm, formHolder, inset = 0;
    function measureHeader() {
        let bottom = 0;
        for (const bar of [topBar, settingsBar]) {
            if (!bar?.isConnected) continue;
            const rect = bar.getBoundingClientRect();
            if (!rect.width || !rect.height || rect.top >= innerHeight / 2) continue;
            const style = getComputedStyle(bar);
            if (style.visibility === 'visible' && style.opacity !== '0') bottom = Math.max(bottom, rect.bottom);
        }
        const next = clamp(Math.ceil(bottom), Math.max(0, innerHeight - 80));
        if (next === inset) return measureArrow();
        inset = next;
        measureArrow();
        setMetric('--msbd-header',inset+'px');
        placeDock();
    }
    const barSize = new ResizeObserver(measureHeader);
    const barStyle = new MutationObserver(measureHeader);
    function bindHeader() {
        const bar = document.getElementById('top-bar');
        const settings = document.getElementById('top-settings-holder');
        const form = document.getElementById('send_form');
        const holder = document.getElementById('form_sheld');
        if (bar===topBar && settings===settingsBar && form===sendForm && holder===formHolder) return;
        topBar = bar;
        settingsBar = settings;
        sendForm = form;
        formHolder = holder;
        barSize.disconnect();
        barStyle.disconnect();
        for (const node of [document.documentElement, document.body, bar, settings, form, holder]) {
            if (node) barStyle.observe(node,{attributeFilter:['style','class','hidden']});
        }
        if (bar) barSize.observe(bar);
        if (settings) barSize.observe(settings);
        if (form) barSize.observe(form);
        if (holder) barSize.observe(holder);
        measureHeader();
    }

    function save() {
        const ctx = globalThis.SillyTavern?.getContext?.();
        if (!ctx?.extensionSettings) return;
        ctx.extensionSettings[settingsKey] = {
            position: {...position}, phoneY, auto, color, layout:preferRail ? 'center' : 'floating', tucked, manual:[...manualNames],
            screen:[...outside].filter(([id])=>!id.startsWith('session:')).map(([id,p])=>({id,...p})),
        };
        ctx.saveSettingsDebounced?.();
    }

    function area(rect) {
        return { w: Math.max(0,innerWidth - rect.width - 16), h:Math.max(0,innerHeight - rect.height - 16) };
    }
    function placeDock() {
        if (phone.matches) return;
        if (rail) {
            // Две кнопки, рамка и отступы. Каждый ярлык занимает 42 px.
            const height = Math.min(110 + 42 * list.childElementCount, innerHeight - inset - 16);
            const top = Math.max(inset + 8, (innerHeight - height) / 2);
            setMetric('--msbd-top',top+'px');
            setMetric('--msbd-height',height+'px');
            return;
        }
        const {w,h} = area(host.getBoundingClientRect());
        setMetric('--msbd-x', Math.round(8+clamp(position.x)*w)+'px');
        setMetric('--msbd-y', Math.round(8+Math.max(inset,clamp(position.y)*h))+'px');
    }
    function place(entry,p) {
        const {w,h} = area(entry.root.getBoundingClientRect());
        placement.placeButton(entry.root, Math.round(8+clamp(p.x)*w),Math.round(8+clamp(p.y)*h),p);
    }
    function contains(x,y) {
        const box = host.getBoundingClientRect();
        return x>=box.left && x<=box.right && y>=box.top && y<=box.bottom;
    }
    function hint(text) {
        get('hint').textContent = text || (picking ? 'Нажми на плавающую кнопку. Esc — отмена.' :
            screen ? 'Стрелка добавит кнопку в док. Можно просто перетащить её сюда.' :
            entries.some(inDock) ? 'Нажми для запуска или вытащи кнопку за пределы дока.' :
            'Перетащи кнопку сюда или нажми «+» и выбери её на экране.');
    }
    function pickMode(value) {
        picked = null;
        picking = value;
        host.toggleAttribute('data-picking',value);
        orb.setAttribute('aria-label',value ? 'Отменить выбор' : 'Открыть док');
        get('add').setAttribute('aria-pressed',String(value));
        hint();
    }
    function setOpen(next) {
        open = next;
        host.toggleAttribute('data-open',open);
        host.removeAttribute('data-behind');
        if (open) screen = false;
        pickMode(false);
        tray.hidden = !open;
        orb.hidden = open;
        orb.setAttribute('aria-expanded',String(open));
        sizePhone();
        syncSheet();
        if (open) scan();
        placeDock();
    }

    function store(entry) {
        const returnToList = phone.matches && picking;
        const current = entries.find(e=>e.root===entry.root);
        manualNodes.add(entry.root);
        if (current) outside.delete(current.id);
        if (entry.name && (!current || current.id===entry.name)) {
            manualNames.add(entry.name);
            outside.delete(entry.name);
        }
        screen = false;
        pickMode(false);
        save();
        if (returnToList) setOpen(true);
        else scan();
    }
    function inDock(entry) {
        return !outside.has(entry.id) && (auto || manualNodes.has(entry.root) || manualNames.has(entry.name));
    }
    function eject(entry,x,y) {
        const rect = entry.root.getBoundingClientRect();
        const {w,h} = area(rect);
        const point = {
            x:clamp((x-8-rect.width/2)/Math.max(1,w)),
            y:clamp((y-8-rect.height/2)/Math.max(1,h)),
        };
        outside.set(entry.id,point);
        parking.release(entry.root);
        place(entry,point);
        save();
        scan();
    }
    function toggleEntry(entry) {
        if (!inDock(entry)) return store(entry);
        if (phone.matches) {
            setOpen(false);
            eject(entry,44,inset+60+(outside.size%4)*60);
            return;
        }
        const rect = host.getBoundingClientRect();
        const right = rect.right + 42 < innerWidth;
        const x = right ? rect.right+42 : rect.left-42;
        const y = rect.top+36+(outside.size%4)*60;
        if (x < 32) eject(entry,rect.left+36,rect.bottom+40 < innerHeight ? rect.bottom+40 : rect.top-40);
        else eject(entry,x,y);
    }
    function launch(entry) {
        if (!entry.root.isConnected) return scan();
        if (phone.matches) setOpen(false);
        // Понижаем только свой слой. Чужое окно сохраняет штатные стили и фокус.
        host.setAttribute('data-behind','');
        parking.release(entry.root);
        // Activate synchronously to keep the browser's user gesture. An expanded
        // panel is excluded from parking until its own launcher becomes compact.
        try { activateButton(entry); }
        catch {
            host.removeAttribute('data-behind');
            if (phone.matches) setOpen(true);
            hint('Не удалось открыть. Вытащи кнопку на экран.');
        }
        // Перепроверяем до отрисовки, чтобы закрытая кнопка не мигала при запуске.
        queueMicrotask(() => { scan(); schedule(); });
    }

    function render() {
        const listed = phone.matches ? entries : entries.filter(entry => inDock(entry) !== screen);
        get('auto').setAttribute('aria-checked',String(auto));
        const count = entries.filter(inDock).length;
        get('badge').textContent = count;
        get('badge').hidden = !count;
        if (!open) return;
        get('phone-title').textContent = 'Расширения · '+listed.length;
        get('stored').textContent = 'В доке · '+count;
        get('screen').textContent = 'На экране · '+(entries.length-count);
        get('stored').setAttribute('aria-pressed',String(!screen));
        get('screen').setAttribute('aria-pressed',String(screen));
        const key = JSON.stringify([phone.matches,screen,...listed.map(e=>[e.id,e.title,inDock(e),ids.get(e.root)])]);
        if (lastRender === key) return;
        lastRender = key;
        const previousTop = list.scrollTop;
        const nodes = listed.map(entry => {
            const {row,main,toggle} = makeRow(entry,!inDock(entry));
            const lookup = () => entries.find(e=>e.id===entry.id);
            draggable(main, () => { const live = lookup(); if (live) launch(live); }, entry);
            toggle.onclick = () => { const live = lookup(); if (live) toggleEntry(live); };
            return row;
        });
        list.replaceChildren(...nodes);
        list.scrollTop = previousTop;
        hint();
        placeDock();
    }

    // Only keep observers on launcher hosts, never on a chat's streaming text.
    const watch = new MutationObserver(() => schedule());
    const sizes = new ResizeObserver(changes => {
        if (changes.some(change => !entries.some(e => e.root === change.target &&
            e.width === e.root.offsetWidth && e.height === e.root.offsetHeight))) schedule();
    });
    let observed = new Set();
    function scan(reposition = false) {
        if (signal.aborted || drag || nativeDrag) return;
        clearTimeout(timer);
        timer = null;
        bindHeader();
        for (const node of manualNodes) if (!node.isConnected) manualNodes.delete(node);
        placement.cleanup();
        const previous = new Set(entries.map(e=>e.root));
        const candidates = new Set();
        entries = findButtons(manualNames, manualNodes, candidates);
        const names = new Set();
        const stored = new Set();
        watch.disconnect();
        for (const entry of entries) {
            const {root,name} = entry;
            if (!ids.has(root)) ids.set(root,++serial);
            entry.id = name && !names.has(name) ? name : 'session:'+ids.get(root);
            names.add(name);
            entry.width = root.offsetWidth;
            entry.height = root.offsetHeight;
            if (inDock(entry)) {
                placement.restore(root);
                stored.add(root);
            }
            else if (outside.has(entry.id) && (!previous.has(root) || reposition)) place(entry,outside.get(entry.id));
        }
        parking.retain(stored);
        for (const root of observed) if (!candidates.has(root)) sizes.unobserve(root);
        const watchOptions = {subtree:true, childList:true,
            attributeFilter:['style','class','hidden','disabled','aria-expanded','aria-disabled','aria-hidden','aria-label','title']};
        for (const root of candidates) {
            if (!observed.has(root)) sizes.observe(root);
            watch.observe(root,watchOptions);
            if (root.shadowRoot) watch.observe(root.shadowRoot,watchOptions);
        }
        observed = candidates;
        render();
    }
    function schedule() {
        if (timer != null || signal.aborted) return;
        timer = setTimeout(()=> { timer=null; scan(); },60);
    }

    function draggable(handle, click, entry = null) {
        let skip = false;
        handle.onpointerdown = event => {
            if ((phone.matches && handle !== orb) || event.button !== 0 || !event.isPrimary || drag || nativeDrag) return;
            skip = false;
            if (phone.matches) measureHeader();
            const rect = host.getBoundingClientRect();
            drag = { id:event.pointerId, startX:event.clientX, startY:event.clientY, entry,
                arrow:phone.matches, origin:phoneY,
                left:rect.left, top:rect.top, moved:false, scrollTop:list.scrollTop, cancelClick:()=>{skip=true;} };
            if (event.isTrusted) handle.setPointerCapture(event.pointerId);
        };
        handle.onclick = event => {
            if (!(skip && event.detail)) click();
            skip = false;
        };
    }
    function followPointer(entry,event) {
        if (ghost.hidden) {
            ghost.textContent = entry.title;
            ghost.hidden = false;
        }
        ghost.style.left = clamp(event.clientX+10,Math.max(0,innerWidth-ghost.offsetWidth))+'px';
        ghost.style.top = clamp(event.clientY-36,Math.max(0,innerHeight-ghost.offsetHeight))+'px';
    }
    function showDrop(over) {
        (open ? tray : orb).classList.toggle('over',over);
        if (open) hint(over ? 'Отпусти, чтобы добавить в док' : '');
    }
    function move(event) {
        if (nativeDrag?.id === event.pointerId) {
            if (Math.hypot(event.clientX-nativeDrag.x,event.clientY-nativeDrag.y) < 5) return;
            if (nativeDrag.preview) followPointer(nativeDrag.entry,event);
            const over = contains(event.clientX,event.clientY);
            if (nativeDrag.over !== over) {
                nativeDrag.over = over;
                showDrop(over);
            }
            return;
        }
        if (!drag || drag.id !== event.pointerId) return;
        const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
        if (drag.arrow) {
            if (!drag.moved && Math.abs(dy) < 8) return;
            drag.moved = true;
            tap = null;
            if (travel > 0) phoneY = clamp((drag.top + dy - minY) / travel);
            placeArrow();
            return;
        }
        if (!drag.moved && Math.hypot(dx,dy)<5) return;
        // Фиксируем направление один раз, чтобы при прокрутке не вынести ярлык.
        if (drag.entry && !drag.moved && list.scrollHeight > list.clientHeight) {
            drag.scrolling = Math.abs(dy) > 2 * Math.abs(dx);
            list.classList.toggle('scrolling',drag.scrolling);
        }
        drag.moved = true;
        if (drag.scrolling) {
            list.scrollTop = drag.scrollTop - dy;
            return;
        }
        if (drag.entry) {
            followPointer(drag.entry,event);
            tray.classList.toggle('over', !contains(event.clientX,event.clientY));
        } else {
            const {w,h} = area(host.getBoundingClientRect());
            position.x = clamp((drag.left+dx-8)/Math.max(1,w));
            position.y = clamp((drag.top+dy-8)/Math.max(1,h));
            placeDock();
        }
    }
    function finish(event) {
        const current = drag;
        if (!current || (event.pointerId!=null && current.id!==event.pointerId)) return;
        drag=null;
        list.classList.remove('scrolling');
        ghost.hidden=true;
        tray.classList.remove('over');
        if (current.moved) {
            current.cancelClick();
            if (current.arrow) {
                if (event.type === 'pointerup') save();
                else { phoneY = current.origin; placeArrow(); }
                schedule();
                return;
            }
            if (current.scrolling) { schedule(); return; }
            if (!current.entry) save();
            else if (event.type==='pointerup' && current.entry.root.isConnected && !contains(event.clientX,event.clientY)) {
                eject(current.entry,event.clientX,event.clientY);
            }
        }
        schedule();
    }
    const capture = {capture:true,signal};
    function onDown(event) {
        if (event.button!==0 || !event.isPrimary || nativeDrag || drag) return;
        suppressClick = false;
        if (event.composedPath().includes(host)) {
            host.removeAttribute('data-behind');
            return;
        }
        if (picking) {
            picked = pickButton(event);
            if (picked) {
                event.preventDefault();
                event.stopImmediatePropagation();
            }
            return;
        }
        if (event.target.closest?.('#chat,#sheld,#send_form,#extensions_settings,#extensions_settings2,dialog,form')) return;
        const path = event.composedPath();
        const entry = entries.find(e=>!inDock(e) && path.includes(e.root)) || pickButton(event,true);
        if (entry) nativeDrag = { entry,id:event.pointerId, x:event.clientX, y:event.clientY, over:false,
            preview: !entry.id || !['hmf-tools','msl-pins-fab','mpp-global-persona-launcher'].includes(entry.root.id) };
    }
    function onUp(event) {
        finish(event);
        if (picked) {
            event.stopImmediatePropagation();
            return;
        }
        if (!nativeDrag || (event.pointerId!=null && event.pointerId!==nativeDrag.id)) return;
        const {entry,x,y} = nativeDrag;
        nativeDrag=null;
        ghost.hidden=true;
        showDrop(false);
        if (event.type==='pointerup' && Math.hypot(event.clientX-x,event.clientY-y)>5 && entry.root.isConnected) {
            if (contains(event.clientX,event.clientY)) {
                // Убираем отпускание и последующий click, чтобы не открыть окно при переносе.
                suppressClick = true;
                event.preventDefault();
                event.stopImmediatePropagation();
                if (event.composedPath().includes(entry.root)) {
                    entry.button.dispatchEvent(new PointerEvent('pointercancel',{
                        pointerId:event.pointerId, pointerType:event.pointerType,
                        clientX:event.clientX, clientY:event.clientY, bubbles:true, composed:true,
                    }));
                }
                store(entry);
                return;
            } else if (entry.id && outside.has(entry.id)) {
                const r = entry.root.getBoundingClientRect();
                const {w,h} = area(r);
                outside.set(entry.id,{x:clamp((r.left-8)/Math.max(1,w)),y:clamp((r.top-8)/Math.max(1,h))});
                save();
            }
        }
        schedule();
    }
    window.addEventListener('pointerdown',onDown,capture);
    window.addEventListener('dragstart',event=>{
        if (nativeDrag && event.composedPath().includes(nativeDrag.entry.root)) event.preventDefault();
    },capture);
    window.addEventListener('pointermove',move,capture);
    window.addEventListener('pointerup',onUp,capture);
    window.addEventListener('pointercancel',event=>{picked=null;onUp(event);},capture);
    window.addEventListener('blur',event=>{picked=null;onUp(event);},{signal});
    window.addEventListener('click',event=>{
        if (suppressClick && event.detail) {
            suppressClick = false;
            event.preventDefault();
            event.stopImmediatePropagation();
            return;
        }
        if (!picking || event.composedPath().includes(host)) return;
        const candidate = picked || pickButton(event);
        picked=null;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!candidate) { hint('Подойдёт компактная плавающая кнопка вне чата.'); return; }
        store(candidate);
    },capture);
    window.addEventListener('keydown',event=>{
        if (event.key!=='Escape') return;
        if (picking) {
            pickMode(false);
            if (phone.matches) setOpen(true);
        } else if (phone.matches && open) setOpen(false);
        else return;
        event.stopPropagation();
    },capture);

    // На сенсорном экране браузер иногда не создаёт click после касания.
    // Обрабатываем только короткий одиночный тап по кнопке, сохраняя прокрутку.
    let tap;
    const surface = host.shadowRoot;
    surface.addEventListener('touchstart', event=>{
        const button = event.target.closest('button');
        const point = event.touches[0];
        tap = phone.matches && button && event.touches.length===1
            ? {button, x:point.clientX, y:point.clientY, time:event.timeStamp} : null;
    },{passive:true,signal});
    surface.addEventListener('touchmove',event=>{
        if (!tap) return;
        const point = event.touches[0];
        if (event.touches.length!==1 || Math.hypot(point.clientX-tap.x,point.clientY-tap.y)>9) tap=null;
    },{passive:true,signal});
    surface.addEventListener('touchcancel',()=>{tap=null;},{signal});
    surface.addEventListener('touchend',event=>{
        const current=tap;
        tap=null;
        if (!current || !event.cancelable || event.touches.length || event.timeStamp-current.time>600) return;
        const point=event.changedTouches[0];
        if (Math.hypot(point.clientX-current.x,point.clientY-current.y)>9 ||
            !current.button.isConnected || !current.button.getClientRects().length) return;
        event.preventDefault();
        current.button.click();
    },{passive:false,signal});

    draggable(orb,()=>setOpen(true));
    draggable(get('dragbar'),()=>{});
    mode.onclick = () => {
        preferRail = !rail;
        tucked = false;
        applyLayout(true);
        save();
    };
    edge.onclick = () => {
        pickMode(false);
        tucked = !tucked;
        syncEdge();
        save();
    };
    get('min').onclick = ()=>setOpen(false);
    get('add').onclick = ()=>{
        if (phone.matches) setOpen(false);
        pickMode(!picking);
    };
    function chooseColor(value) {
        color = value;
        setColor(color);
        save();
    }
    get('theme').onclick = ()=>chooseColor('');
    for (const button of swatches) button.onclick = ()=>chooseColor(button.value);
    get('color').oninput = event=>setColor(event.target.value);
    get('color').onchange = event=>chooseColor(event.target.value);
    get('auto').onclick = ()=>{
        auto=!auto;
        pickMode(false);
        screen=false;
        save();
        scan();
        hint(auto ? 'Новые плавающие кнопки попадут в док.' : 'В доке останутся только добавленные вручную.');
    };
    get('screen').onclick = ()=>{ screen=true; pickMode(false); render(); };
    get('stored').onclick = ()=>{ screen=false; pickMode(false); render(); };
    const observer = new MutationObserver(records=>{
        if (records.some(({target,attributeName}) => target !== host &&
            (attributeName!=='class' || target.parentElement===document.body || observed.has(target)) &&
            !target.closest?.('#chat,#sheld,#send_form,#msbd-root'))) schedule();
    });
    observer.observe(document.body,{subtree:true,childList:true,attributeFilter:['aria-expanded','hidden','class','disabled','aria-hidden','inert']});
    setPhone(phone.matches);
    function adaptLayout() {
        const keepOpen = open && !rail;
        if (drag) finish({type:'cancel'});
        nativeDrag=null;
        ghost.hidden=true;
        setPhone(phone.matches);
        applyLayout(keepOpen);
    }
    desktop.addEventListener('change',adaptLayout,{signal});
    phone.addEventListener('change',adaptLayout,{signal});
    applyLayout();
    const dockSize = new ResizeObserver(()=>{ if (!rail) placeDock(); });
    dockSize.observe(host);
    window.addEventListener('resize',()=>{ sizePhone(); measureHeader(); placeDock(); scan(true); },{signal});
    document.addEventListener('transitionend',event=>{
        if (event.target===topBar || event.target===settingsBar || event.target===sendForm || event.target===formHolder) measureHeader();
    },{signal});
    placeDock();
    scan();
    return () => {
        abort.abort();
        clearTimeout(timer);
        observer.disconnect();
        watch.disconnect();
        sizes.disconnect();
        dockSize.disconnect();
        barSize.disconnect();
        barStyle.disconnect();
        parking.dispose();
        placement.cleanup(true);
        host.remove();
    };
}

export function init() {
    if (!destroy && document.body) destroy=start();
}
export function dispose() {
    document.removeEventListener('DOMContentLoaded',init);
    destroy?.();
    destroy=undefined;
}
if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true});
else init();
