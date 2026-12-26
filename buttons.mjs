/* Copyright (c) 2026 MistraelSL. All rights reserved. See LICENSE. */
const protectedArea = [
    '#msbd-root','#chat','#sheld','#top-bar','#top-settings-holder','#form_sheld','#send_form',
    '#extensions_settings','#extensions_settings2','#left-nav-panel','#right-nav-panel',
    '[inert]','[hidden]','[aria-hidden=true]','dialog','[role=dialog]','[role=menu]','[contenteditable]','form','nav','textarea','input','select',
].join(',');
const hint = /(?:^|[-_])(?:fab|float(?:ing)?|launcher|quick[-_]?(?:btn|button)|bubble|orb)(?:$|[-_])|floating(?:btn|button)|float(?:btn|button)|launcher$/i;
const controls = 'button,[role="button"],[tabindex="0"]';
const known = new Map([
    ['hmf-tools', ['Скрытые сообщения','eye']],
    ['msl-pins-fab', ['Галерея','gallery']],
    ['mpp-global-persona-launcher', ['Персоны','users']],
]);

function iconFor(label) {
    if (/заметк|запис|notes?|pencil/i.test(label)) return 'note';
    if (/книг|библиотек|book|library/i.test(label)) return 'book';
    if (/избранн|favou?rite|star/i.test(label)) return 'star';
    if (/галере|картин|изображ|image|photo|gallery/i.test(label)) return 'gallery';
    if (/персон|аватар|persona|avatar/i.test(label)) return 'users';
    return 'box';
}

function stableName(el) {
    if (el.id) return '#' + el.id;
    return [...el.classList].filter(c => !/^(?:fa(?:s|r|b)?(?:-|$)|is-|(?:active|hidden|open|dragging|selected|button|btn|menu_button)$)/i.test(c) || c === 'fab').sort().join('.');
}

function looksFloating(root) {
    const matches = text => hint.test(text.replace(/([a-z0-9])([A-Z])/g,'$1-$2'));
    return known.has(root.id) || matches(root.id) || [...root.classList].some(matches);
}

function getControl(root, manual) {
    if (root.id === 'hmf-tools') return root.shadowRoot?.getElementById('launcher');
    if (root.id === 'mpp-global-persona-launcher') return root.querySelector('.mpp-global-persona-button');
    if (root.matches(controls)) return root;
    const inside = [...(root.shadowRoot || root).querySelectorAll(controls)]
        .filter(el => !el.hidden && el.getClientRects().length);
    if (inside.length === 1) return inside[0];
    if (!inside.length && (manual || looksFloating(root))) return root;
    return null;
}

function readButton(root, manual, direct = false) {
    if (!(root instanceof HTMLElement) || root.closest(protectedArea) ||
        root.matches('html,body,section,header,footer,aside,script,style,svg,a[href],iframe,video,canvas')) return null;
    if (!manual && !looksFloating(root)) return null;
    const style = getComputedStyle(root);
    if (style.position !== 'fixed' || style.display === 'none') return null;
    const rect = root.getBoundingClientRect();
    const max = manual ? 180 : 108;
    if (rect.width < 18 || rect.height < 18 || rect.width > max || rect.height > max) return null;
    const button = getControl(root,manual);
    if (!button || button.hidden || button.disabled || !button.getClientRects().length ||
        (direct && !looksFloating(root) && !button.matches(controls) && !button.onclick && !button.title && !button.hasAttribute('aria-label')) ||
        root.matches('[aria-disabled=true]') || button.matches('a[href],[aria-disabled=true]') ||
        button.closest('form, [contenteditable]') || button.getAttribute('aria-expanded') === 'true' ||
        root.matches('.is-open, [open]') || root.querySelector('[role=dialog]:not([hidden])')) return null;
    if (!root.hasAttribute('data-msbd-away') &&
        (style.visibility !== 'visible' || style.opacity === '0' || getComputedStyle(button).visibility !== 'visible')) return null;

    const name = stableName(root) || stableName(button);
    const label = (button.getAttribute('aria-label') || button.title || root.title || '').trim().slice(0,64);
    if (!name && !manual) return null;
    const [title, icon] = known.get(root.id) || [label || name.replace(/^[#.]/,'').replace(/[-_]+/g,' ') || 'Кнопка', iconFor(label || name)];
    return {root,button,name,title,icon};
}

export function pickButton(event, direct = false) {
    for (const el of event.composedPath()) {
        if (!(el instanceof HTMLElement)) continue;
        if (el.id === 'msbd-root' || el.matches(protectedArea)) break;
        if (el.getRootNode() !== document) continue;
        const entry = readButton(el,true,direct);
        if (entry) return entry;
    }
    return null;
}

export function findButtons(manualNames, manualNodes, candidates) {
    const found = [];
    const seen = new Set();
    const options = document.querySelectorAll('body > *, body > div > *, [id*="float" i], [class*="float" i], [id*="fab" i], [class*="fab" i], [id*="launcher" i], [class*="launcher" i], [class*="bubble" i], [id*="bubble" i], [id*="quick" i], [class*="quick" i], [id$="orb" i], [class$="orb" i]');
    const add = root => {
        if (seen.has(root) || !root.isConnected || root.closest(protectedArea)) return;
        seen.add(root);
        const manual = manualNodes.has(root) || manualNames.has(stableName(root));
        if (!(root instanceof HTMLElement) || (!manual && !looksFloating(root))) return;
        // Кнопка может появиться в DOM до загрузки стилей или быть временно выключена.
        candidates.add(root);
        const entry = readButton(root, manual);
        if (entry && !found.some(existing => existing.button === entry.button)) found.push(entry);
    };
    for (const root of options) add(root);
    for (const root of manualNodes) add(root);
    for (const name of manualNames) {
        if (typeof name !== 'string' || !name.startsWith('#')) continue;
        const root = document.getElementById(name.slice(1));
        if (root) add(root);
    }
    return found;
}

export function activateButton(entry) {
    // Pin Gallery opens on pointerup or Enter, not on a synthetic click.
    if (entry.root.id === 'msl-pins-fab') {
        entry.button.dispatchEvent(new KeyboardEvent('keydown', { key:'Enter', bubbles:true, cancelable:true }));
    } else {
        entry.button.click();
    }
}

export function createParking() {
    // The originals retain their DOM parents, native listeners and dimensions.
    const sheets = new Map();
    const parked = new Set();
    const overrides = new Map();
    // Высокоприоритетные слои тем (например, all:initial!important)
    // могут перебить обычный !important. Сохраняем только конфликтующие свойства.
    function protect(root) {
        const computed = getComputedStyle(root);
        for (const [property,value] of [['transition-property','none'],['visibility','hidden'],['opacity','0'],['pointer-events','none']]) {
            if (computed.getPropertyValue(property) === value) continue;
            if (!overrides.has(root)) overrides.set(root,new Map());
            const {style} = root;
            const saved = overrides.get(root);
            if (!saved.has(property)) saved.set(property, {
                value:style.getPropertyValue(property), priority:style.getPropertyPriority(property), applied:value,
            });
            style.setProperty(property,value,'important');
        }
    }
    function install(tree) {
        if (sheets.has(tree)) return;
        const sheet = new CSSStyleSheet();
        const selector = tree === document ? 'body [data-msbd-away]' : ':host([data-msbd-away])';
        sheet.replaceSync(selector + '{visibility:hidden!important;pointer-events:none!important;opacity:0!important;transition:none!important}' +
            selector + ' *{visibility:hidden!important;pointer-events:none!important}');
        tree.adoptedStyleSheets = [...tree.adoptedStyleSheets, sheet];
        sheets.set(tree, sheet);
    }
    function release(root) {
        if (!parked.delete(root)) return;
        for (const [property,old] of overrides.get(root) || []) {
            if (root.style.getPropertyValue(property) === old.applied && root.style.getPropertyPriority(property) === 'important') {
                root.style.setProperty(property,old.value,old.priority);
            }
        }
        overrides.delete(root);
        root.removeAttribute('data-msbd-away');
    }
    function retain(roots) {
        for (const root of parked) if (!roots.has(root)) release(root);
        for (const root of roots) {
            install(document);
            if (root.shadowRoot) install(root.shadowRoot);
            if (!parked.has(root)) {
                root.setAttribute('data-msbd-away','');
                parked.add(root);
                protect(root);
            }
        }
        for (const [tree,sheet] of sheets) {
            if (tree !== document && !parked.has(tree.host)) {
                tree.adoptedStyleSheets = tree.adoptedStyleSheets.filter(s => s !== sheet);
                sheets.delete(tree);
            }
        }
    }
    function dispose() {
        retain(new Set());
        for (const [tree,sheet] of sheets) tree.adoptedStyleSheets = tree.adoptedStyleSheets.filter(s => s !== sheet);
        sheets.clear();
    }
    return { retain, release, dispose };
}

export function createPlacement() {
    const moved = new Map();
    function placeButton(root, x, y, point) {
        if (root.id === 'hmf-tools' && !root.dispatchEvent(new CustomEvent('msbd-place', {
            detail: {...point}, cancelable: true,
        }))) return;
        const style = root.style;
        const coords = root.id === 'hmf-tools' ? {'--hmf-x':x+'px','--hmf-y':y+'px'} :
            {right:'auto', bottom:'auto', left:x+'px', top:y+'px'};
        if (!moved.has(root)) moved.set(root,new Map());
        const props = moved.get(root);
        for (const [key,value] of Object.entries(coords)) {
            if (!props.has(key)) props.set(key,{value:style.getPropertyValue(key),priority:style.getPropertyPriority(key)});
            style.setProperty(key,value,'important');
            props.get(key).applied = value;
        }
    }
    function restore(root) {
        for (const [key,old] of moved.get(root) || []) {
            if (root.style.getPropertyValue(key) === old.applied && root.style.getPropertyPriority(key) === 'important') {
                root.style.setProperty(key,old.value,old.priority);
            }
        }
        moved.delete(root);
    }
    function cleanup(all = false) {
        for (const root of moved.keys()) if (all || !root.isConnected) restore(root);
    }
    return {placeButton, restore, cleanup};
}
