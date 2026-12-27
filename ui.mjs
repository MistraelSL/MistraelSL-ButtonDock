/* Copyright (c) 2026 MistraelSL. All rights reserved. See LICENSE. */
const strokes = {
    rail:'M5 4h14v16H5zM13 4v16M16 8h.1M16 12h.1M16 16h.1',
    arrow:'M15 5l-7 7 7 7', close:'M6 6l12 12M6 18 18 6',
    plus:'M12 5v14M5 12h14', minus:'M5 12h14', back:'M19 12H5m7-7-7 7 7 7',
    pop:'M7 17 19 5M8 5h11v11M5 7v12h12',
    dock:'M4 3h6v7H3V4zM15 3h5l1 1v6h-7V4zM3 14h7v7H4l-1-1zM14 14h7v6l-1 1h-6z',
    gallery:'M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15 8h1',
    users:'M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-6 8a6 6 0 0 1 12 0m1-16a4 4 0 0 1 0 8m2 3a5 5 0 0 1 5 5',
    eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Zm7 0a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
    box:'M12 3 3 8v9l9 5 9-5V8zM3 8l9 5 9-5M12 13v9',
    note:'M15 5l4 4M4 20l5-1L21 7a2.8 2.8 0 0 0-4-4L5 15z',
    book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
    palette:'M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1-3.7 2 2 0 0 1 1-3.7h3a3 3 0 0 0 3-3C21 6.5 17 3 12 3ZM7 11h.5M10 7h.5M15 7h.5M18 10h.5',
    grip:'M8 5h.2M15 5h.2M8 12h.2M15 12h.2M8 19h.2M15 19h.2',
};
function svg(id) {
    return `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="${id==='grip'?3:1.75}" stroke-linejoin="round" stroke-linecap="round"><path d="${strokes[id]}"/></svg>`;
}

export function mountDock() {
    const host = document.createElement('msbd-dock');
    host.id = 'msbd-root';
    const root = host.attachShadow({mode:'open'});
    root.innerHTML = `<style>
        :host { all:initial!important; position:fixed!important; display:block!important;
            left:var(--msbd-x,10px)!important; top:var(--msbd-y,10px)!important;
            z-index:9990!important; color:var(--ink)!important; font:13px/1.35 system-ui,sans-serif!important;
            user-select:none!important; -webkit-user-select:none!important;
            direction:ltr!important; unicode-bidi:isolate!important; writing-mode:horizontal-tb!important;
            -webkit-text-size-adjust:100%!important; text-size-adjust:100%!important;
            -webkit-text-fill-color:currentColor!important; color-scheme:dark!important;
            pointer-events:auto!important; visibility:visible!important; box-sizing:border-box!important;
            --msbd-choice:initial!important; --msbd-header:0px!important;
            --msbd-x:10px!important; --msbd-y:10px!important;
            --msbd-height:auto!important; --msbd-top:0px!important;
            --msbd-vw:100vw!important; --msbd-vh:100vh!important; }
        :host::before,:host::after{content:none!important}
        :host {
            --tone:var(--msbd-choice,var(--SmartThemeQuoteColor,var(--SmartThemeBodyColor,#b8acf2)))!important;
            --accent:color-mix(in srgb,var(--tone) 50%,white)!important;
            --ink:color-mix(in srgb,var(--tone) 8%,white)!important;
            --muted:color-mix(in srgb,var(--tone) 12%,#ddd)!important;
            --glass:color-mix(in srgb,var(--tone) 13%,#131315e8)!important;
            --raised:color-mix(in srgb,var(--tone) 21%,#171719)!important;
            --wash:color-mix(in srgb,var(--accent) 15%,transparent)!important;
            --line:color-mix(in srgb,var(--accent) 24%,transparent)!important;
        }
        #palette{display:flex;align-items:center;justify-content:space-between;gap:2px;padding:3px 4px 7px}
        #theme{font-size:12px;padding:0 6px}
        #theme[aria-pressed=true]{color:var(--accent);background:var(--wash)}
        .swatch,#custom{position:relative;display:grid;place-items:center;flex:0 1 29px;height:32px;cursor:pointer}
        .swatch::after{content:"";width:16px;height:16px;border-radius:50%;background:var(--swatch);border:1px solid #fff3}
        .swatch[aria-pressed=true]::after,#custom.active{outline:2px solid var(--ink);outline-offset:2px}
        #custom{border-radius:8px;color:var(--accent);overflow:hidden}
        #custom:focus-within{outline:2px solid var(--accent)}
        #custom input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
        * {box-sizing:border-box; -webkit-text-fill-color:currentColor}
        button{appearance:none;-webkit-appearance:none;letter-spacing:normal;text-transform:none;text-shadow:none}
        [hidden]{display:none!important}
        svg{width:18px;height:18px;flex:none;pointer-events:none}
        button{display:flex;align-items:center;justify-content:center;gap:7px;min-height:32px;
            padding:0 6px;font:inherit;color:inherit;cursor:pointer;background:transparent;
            border:0;border-radius:10px;touch-action:manipulation}
        button:hover{background:#ffffff12} button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
        .glass{background:linear-gradient(130deg,#ffffff11,transparent 58%),var(--glass);
            backdrop-filter:blur(20px) saturate(155%);border:1px solid #ffffff36;
            box-shadow:inset 0 1px #ffffff18,0 6px 24px #07091438}
        #orb{position:relative;width:48px;height:48px;border-radius:50%;touch-action:none;color:var(--accent)}
        #orb:hover{background-color:var(--raised)}
        #orb svg{width:22px;height:22px}
        #badge{position:absolute;right:-3px;top:-3px;min-width:19px;border-radius:12px;
            padding:0 4px;font:700 11px/19px system-ui;color:#111;background:var(--accent)}
        #tray{width:min(278px,calc(100vw - 16px));max-height:calc(100dvh - var(--msbd-header,0px) - 16px);overflow:auto;
            font-size:13px;border-radius:18px;padding:8px;overscroll-behavior:contain}
        header,nav,.item,#dragbar{display:flex;align-items:center;gap:4px}
        #dragbar{touch-action:none;cursor:grab;min-height:32px;flex:1;font-weight:650}
        #dragbar svg{color:var(--muted)}
        #add{color:var(--accent)}
        #auto{width:100%;justify-content:space-between;font-size:12px;padding:0 7px;margin:4px 0;color:var(--ink)}
        #auto::after{content:"";width:31px;height:18px;border-radius:20px;background:
            radial-gradient(circle at 9px center,var(--muted) 5px,transparent 6px),#ffffff27}
        #auto[aria-checked=true]::after{background:
            radial-gradient(circle at 22px center,#111 5px,transparent 6px),var(--accent)}
        #list:empty{display:none}
        #hint{min-height:44px}
        #orb.over,#tray.over{background-color:var(--raised);outline:2px solid var(--accent);outline-offset:2px}
        @media(pointer:coarse){
            #tray button,#dragbar{min-height:40px}
            #tray .item button:first-child{touch-action:pan-y;min-height:48px}
            #tray .item button:last-child,#add,#min{min-width:40px}
        }
        nav{background:#0002;border-radius:11px;padding:3px;margin:6px 0}
        nav button{flex:1;min-height:29px;font-size:12px}
        nav button[aria-pressed=true]{color:var(--accent);background:var(--wash);box-shadow:inset 0 0 0 1px var(--line)}
        #list{max-height:min(238px,45dvh);overflow-y:auto;scrollbar-width:thin;overscroll-behavior:contain}
        .item{padding:2px 0}
        .item button:first-child{min-width:0;flex:1;justify-content:flex-start;min-height:43px;touch-action:none}
        .item span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:none}
        .item button:first-child svg{color:var(--accent);padding:6px;width:30px;height:30px;background:#ffffff0c;
            border:1px solid var(--line);border-radius:10px}
        .item button:last-child{color:var(--muted)}
        #hint{border-top:1px solid var(--line);padding:8px 5px 2px;color:var(--muted);font-size:12px}
        #ghost{position:fixed;pointer-events:none;max-width:205px;border-radius:16px;
            padding:7px 12px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        #orb.over,#tray.over,#ghost{border-color:var(--accent);box-shadow:0 0 0 2px var(--line)}
        #add[aria-pressed=true]{background:var(--wash)}
        #list.scrolling button{cursor:grabbing}
        :host([data-behind]){z-index:31!important}
        #phone-title,#pick-note{display:none}
        :host([data-phone]){left:auto!important;right:0!important;top:var(--msbd-arrow-y,calc(50vh - 30px))!important;
            z-index:9990!important}
        :host([data-phone][data-behind]){z-index:31!important}
        :host([data-phone]) #orb{width:calc(48px + env(safe-area-inset-right,0px));height:var(--msbd-arrow-height,60px);
            padding-right:env(safe-area-inset-right,0px);border-right:0;border-radius:20px 0 0 20px;
            touch-action:none;-webkit-touch-callout:none;box-shadow:-3px 4px 16px #0005;background-color:var(--raised)}
        :host([data-phone]) #orb svg{width:26px;height:26px;stroke-width:2.5}
        :host([data-phone]) :is(#badge,#dragbar,nav){display:none}
        :host([data-phone][data-open]),#sheet{
            --start:max(var(--msbd-header,0px),env(safe-area-inset-top,0px));
            position:fixed!important;inset:var(--start) auto auto 0!important;
            width:var(--msbd-vw,100vw)!important;height:calc(var(--msbd-vh,100vh) - var(--start))!important;
            max-width:none!important;max-height:none!important;margin:0!important;
            padding:0!important;border:0!important;z-index:9990!important}
        #sheet{background:transparent;color:inherit;font:inherit;overflow:hidden}
        #sheet::backdrop{background:#09091455}
        :host([data-phone]) #tray{width:100%;height:100%;max-height:none;display:flex;flex-direction:column;
            padding:8px max(12px,env(safe-area-inset-right,0px)) max(8px,env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px));
            border-radius:18px 18px 0 0;font-size:15px}
        :host([data-phone]) header{flex:none;padding-bottom:7px;border-bottom:1px solid var(--line)}
        :host([data-phone]) #phone-title{display:block;flex:1;font-size:17px;font-weight:650;padding-left:6px}
        :host([data-phone]) :is(#add,#min,.item button:last-child){width:44px;min-height:44px}
        :host([data-phone]) #list{flex:1 1 auto;min-height:76px;max-height:none;touch-action:pan-y;
            overscroll-behavior:contain}
        :host([data-phone]) .item{border-bottom:1px solid var(--line)}
        :host([data-phone]) .item button:first-child{touch-action:pan-y;min-height:50px;gap:12px}
        :host([data-phone]) .item button:first-child svg{width:34px;height:34px}
        :host([data-phone]) #auto{flex:none;border-top:1px solid var(--line);font-size:14px}
        :host([data-phone]) #palette{flex:none;align-self:center;width:min(100%,390px)}
        :host([data-phone]) #palette :is(.swatch,#custom){flex-basis:36px;min-height:40px}
        :host([data-phone]) .swatch::after{width:21px;height:21px}
        :host([data-phone]) #hint{display:none}
        :host([data-phone]) #list:empty + #auto{margin-top:auto}
        :host([data-phone]) #list:empty ~ #hint{display:block}
        :host([data-phone]) #tray{background:linear-gradient(155deg,var(--wash),transparent 40%),var(--glass)}
        @media(min-width:701px) and (pointer:coarse){
            #tray{width:min(316px,calc(100vw - 16px))}
            #list{max-height:min(350px,48dvh)}
            .item button:first-child{font-size:14px}
        }
        :host([data-phone][data-picking]) #pick-note{display:block;position:absolute;right:calc(100% + 6px);
            width:min(240px,65vw);top:0;padding:9px 12px;border-radius:14px;pointer-events:none}
        @media(min-width:570px) and (max-height:500px){
            :host([data-phone]) #tray{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:auto minmax(74px,1fr) auto;gap:0 12px}
            :host([data-phone]) :is(header,#list,#hint){grid-column:1/-1}
            :host([data-phone]) #list{grid-row:2}
            :host([data-phone]) :is(#auto,#palette){grid-row:3}
            :host([data-phone]) #list:empty ~ #hint{grid-row:2}
        }
        #mode{color:var(--accent)}
        :host([data-rail]){left:auto!important;right:6px!important;top:var(--msbd-top)!important;
            height:var(--msbd-height)!important;width:54px!important}
        @media(prefers-reduced-motion:no-preference){
            :host([data-rail]){transition:height .18s ease,top .18s ease,right .18s ease!important}
        }
        :host([data-rail][data-tucked]){right:-55px!important}
        #edge{position:absolute;top:calc(50% - 23px);right:100%;width:21px!important;
            height:46px!important;padding:0;border-radius:14px 0 0 14px!important;color:var(--accent)}
        :host(:not([data-tucked])) #edge svg{transform:rotate(180deg)}
        :host([data-rail]) :is(#min,#palette){display:none}
        :host([data-rail][data-picking]) #hint{display:block;position:fixed;right:88px;top:45%;
            width:min(240px,50vw);background:var(--glass);padding:10px;border-radius:12px;pointer-events:none}
        :host([data-rail]) #tray{width:54px;height:100%;max-height:none;display:flex;
            flex-direction:column;align-items:center;gap:4px;padding:5px 0;overflow:visible;
            border-radius:17px;background:linear-gradient(170deg,#ffffff12,transparent 42%),var(--glass)}
        :host([data-rail]) header{display:contents}
        :host([data-rail]) :is(nav,#dragbar,#auto,.item button:last-child,#hint:not(.popup)){display:none}
        :host([data-rail]) #list{display:block;flex:1;min-height:0;width:100%;max-height:none;
            scrollbar-width:none;touch-action:none;border-block:1px solid var(--line);padding:4px 0}
        :host([data-rail]) #list::-webkit-scrollbar{display:none}

        :host([data-rail]) #add{order:2}

        :host([data-rail]) button{width:40px;height:40px;min-height:40px;flex:none;border-radius:12px}
        :host([data-rail]) #mode{background:var(--wash)}
        :host([data-rail]) .item{justify-content:center;padding:1px 0}
        :host([data-rail]) .item button:first-child{min-height:40px;flex:none;justify-content:center;padding:0;touch-action:none}
        :host([data-rail]) .item span{display:none}
        :host([data-rail]) .item button:first-child svg{width:21px;height:21px;padding:0;border:0;
            border-radius:0;color:var(--accent);background:none}
        :host([data-rail]) .item button[data-letter]::before{content:attr(data-letter);font:600 16px/1 system-ui}
        :host([data-rail]) .item button[data-letter] svg{display:none}
        :host([data-rail]) .item button:hover{background:var(--wash)}
        :host([data-rail]) #list.scrolling,:host([data-rail]) #list.scrolling button{cursor:grabbing}
        :host([data-rail]) #tray.over{outline:2px solid var(--accent)}
    </style>
    <button id="edge" class="glass" aria-controls="tray" hidden>${svg('arrow')}</button>
    <button id="orb" class="glass" aria-label="Док кнопок" title="Открыть док · Перетащи для перемещения">${svg('dock')}<span id="badge"></span></button>
    <div id="pick-note" role="status" class="glass">Коснись кнопки на экране. Стрелка отменяет выбор.</div>
    <section id="tray" class="glass" aria-label="Док кнопок" hidden>
      <header><div id="phone-title"></div><div id="dragbar" title="Перетащить док">${svg('grip')}Док кнопок</div>
      <button id="mode" hidden>${svg('rail')}</button>
      <button id="add" title="Добавить кнопку с экрана" aria-label="Добавить кнопку с экрана" aria-pressed="false">${svg('plus')}</button>
      <button id="min" title="Свернуть док" aria-label="Свернуть док">${svg('minus')}</button></header>
      <nav><button id="stored">В доке</button><button id="screen">На экране</button></nav>
      <div id="list"></div>
      <button id="auto" role="switch" aria-checked="true" title="Автоматически собирать знакомые плавающие кнопки">Автосбор кнопок</button>
      <div id="palette" role="group" aria-label="Цвет дока">
        <button id="theme" title="Использовать цвет темы SillyTavern">По теме</button>
        <label id="custom" title="Свой цвет">${svg('palette')}<input type="color" id="color" aria-label="Свой цвет дока"></label>
      </div>
      <div id="hint" role="status"></div>
    </section>
    <dialog id="sheet" aria-labelledby="phone-title"></dialog>
    <div id="ghost" class="glass" hidden></div>`;
    document.body.append(host);
    // Keep runtime geometry in the shadow cascade. Page CSS cannot replace these variables.
    const privateStyle = root.querySelector('style').sheet.cssRules[0].style;
    const setMetric = (name, value) => privateStyle.setProperty(name, value, 'important');
    const get = id => root.getElementById(id);
    const swatches = [
        ['#e23645','Рубиновый'],['#e6a14c','Янтарный'],['#46b89e','Мятный'],
        ['#539bfa','Голубой'],['#b69aff','Сиреневый'],
    ].map(([color,label])=>{
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'swatch';
        button.value = color;
        button.title = label;
        button.setAttribute('aria-label',label);
        button.style.setProperty('--swatch',color);
        get('custom').before(button);
        return button;
    });
    function setColor(color) {
        setMetric('--msbd-choice',color || 'initial');
        get('theme').setAttribute('aria-pressed',String(!color));
        for (const swatch of swatches) swatch.setAttribute('aria-pressed',String(swatch.value===color));
        get('custom').classList.toggle('active',!!color && !swatches.some(b=>b.value===color));
        if (color && get('color').value!==color) get('color').value=color;
    }
    function setPhone(phone) {
        host.toggleAttribute('data-phone',phone);
        const orb = get('orb');
        orb.querySelector('svg').outerHTML = svg(phone ? 'arrow' : 'dock');
        orb.title = phone ? 'Нажми, чтобы открыть · Потяни вверх или вниз' : 'Открыть док · Перетащи для перемещения';
        orb.setAttribute('aria-controls','tray');
        get('min').innerHTML = svg(phone ? 'close' : 'minus');
    }
    return {host, get, swatches, setColor, setPhone, setMetric};
}

export function makeRow(entry, outside) {
    const row = document.createElement('div');
    row.className = 'item';
    const main = document.createElement('button');
    main.innerHTML = svg(entry.icon) + '<span></span>';
    main.lastElementChild.textContent = entry.title;
    if (entry.icon==='box') main.dataset.letter = Array.from(entry.title.trim())[0]?.toUpperCase() || '•';
    main.setAttribute('aria-label',entry.title);
    main.title = entry.title + ' · Нажми для запуска или перетащи на экран';
    const toggle = document.createElement('button');
    toggle.innerHTML = svg(outside ? 'back' : 'pop');
    toggle.title = outside ? 'Вернуть в док' : 'Вынести на экран';
    toggle.setAttribute('aria-label', toggle.title + ' · ' + entry.title);
    row.append(main,toggle);
    return {row,main,toggle};
}
