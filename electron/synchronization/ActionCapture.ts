/**
 * Master Browser Event Capture & DOM Target Resolution Engine
 * 
 * Captures events in the Master WebContents and builds normalized BrowserCommand objects.
 * Generates client JS snippets for Slave WebContents to locate and execute actions with fallback strategies:
 * 1. Stable Element ID
 * 2. Data attributes (data-testid, data-id, etc.)
 * 3. Element name attribute
 * 4. ARIA role & accessible name
 * 5. CSS selector path
 * 6. XPath query
 * 7. Viewport X/Y coordinates fallback
 */

export const MASTER_CAPTURE_SCRIPT = `
(function() {
  if (window.__mbcCaptureInjected) return;
  window.__mbcCaptureInjected = true;

  function sendEvent(type, payload) {
    if (window.ipcRenderer) {
      window.ipcRenderer.send('mbc-master-action', { type: type, ...payload, timestamp: Date.now() });
    }
  }

  var lastCapturedUrl = window.location.href;

  function checkUrlChange() {
    var currentUrl = window.location.href;
    if (currentUrl && currentUrl !== lastCapturedUrl && currentUrl !== 'about:blank') {
      lastCapturedUrl = currentUrl;
      sendEvent('navigate', { url: currentUrl });
    }
  }

  // Intercept HTML5 History API for SPAs (YouTube, Twitter, Facebook, React apps)
  try {
    var originalPushState = history.pushState;
    if (originalPushState) {
      history.pushState = function() {
        var ret = originalPushState.apply(this, arguments);
        setTimeout(checkUrlChange, 50);
        return ret;
      };
    }

    var originalReplaceState = history.replaceState;
    if (originalReplaceState) {
      history.replaceState = function() {
        var ret = originalReplaceState.apply(this, arguments);
        setTimeout(checkUrlChange, 50);
        return ret;
      };
    }

    window.addEventListener('popstate', function() { setTimeout(checkUrlChange, 50); });
    window.addEventListener('hashchange', function() { setTimeout(checkUrlChange, 50); });

    // High-frequency URL change poller for SPA video/link clicks
    setInterval(checkUrlChange, 250);
  } catch(e) {}

  function getElementTarget(el) {
    if (!el || el === document || el === document.body || el === document.documentElement) {
      return { selector: 'body' };
    }

    var target = {};

    // Tag name
    target.tagName = el.tagName ? el.tagName.toLowerCase() : undefined;

    // 1. Stable ID
    if (el.id && typeof el.id === 'string' && !el.id.match(/^[0-9]/) && !el.id.includes(':')) {
      target.id = el.id;
    }

    // 2. Data Attributes
    var dataAttrs = {};
    if (el.attributes) {
      for (var i = 0; i < el.attributes.length; i++) {
        var attr = el.attributes[i];
        if (attr.name.startsWith('data-')) {
          dataAttrs[attr.name] = attr.value;
        }
      }
    }
    if (Object.keys(dataAttrs).length > 0) {
      target.dataAttributes = dataAttrs;
    }

    // 3. Name attribute
    if (el.name && typeof el.name === 'string') {
      target.name = el.name;
    }

    // 4. Role
    var role = el.getAttribute && el.getAttribute('role');
    if (role) {
      target.role = role;
    }

    // 5. ARIA Label / Title / Placeholder
    var ariaLabel = el.getAttribute && el.getAttribute('aria-label');
    if (ariaLabel) target.ariaLabel = ariaLabel;

    var title = el.getAttribute && el.getAttribute('title');
    if (title) target.title = title;

    var placeholder = el.getAttribute && el.getAttribute('placeholder');
    if (placeholder) target.placeholder = placeholder;

    // 6. Text content (trimmed, max 50 chars for button/link text matching)
    var textContent = (el.innerText || el.textContent || '').trim();
    if (textContent && textContent.length < 60 && !['input', 'textarea', 'select'].includes(target.tagName)) {
      target.text = textContent;
    }

    // 7. CSS Selector Path
    try {
      target.selector = getCssSelector(el);
    } catch (e) {}

    // 8. XPath
    try {
      target.xpath = getElementXPath(el);
    } catch (e) {}

    // 9. Coordinates Fallback
    try {
      var rect = el.getBoundingClientRect();
      target.x = Math.round(rect.left + (rect.width / 2));
      target.y = Math.round(rect.top + (rect.height / 2));
    } catch (e) {}

    return target;
  }

  function getCssSelector(el) {
    if (el.id) return '#' + CSS.escape(el.id);
    var path = [];
    while (el && el.nodeType === Node.ELEMENT_NODE) {
      var selector = el.nodeName.toLowerCase();
      if (el.className && typeof el.className === 'string') {
        var classes = el.className.trim().split(/\\s+/).filter(Boolean);
        if (classes.length > 0 && classes.length < 4) {
          selector += '.' + classes.map(c => CSS.escape(c)).join('.');
        }
      }
      var sibling = el;
      var nth = 1;
      while (sibling = sibling.previousElementSibling) {
        if (sibling.nodeName.toLowerCase() === selector) nth++;
      }
      if (nth !== 1) selector += ':nth-of-type(' + nth + ')';
      path.unshift(selector);
      el = el.parentNode;
      if (el && (el.nodeName === 'BODY' || el.nodeName === 'HTML')) break;
    }
    return path.join(' > ');
  }

  function getElementXPath(el) {
    if (el.id) return '//*[@id="' + el.id + '"]';
    var parts = [];
    for (; el && el.nodeType === Node.ELEMENT_NODE; el = el.parentNode) {
      var id = 0;
      var hasSiblings = false;
      for (var sibling = el.previousSibling; sibling; sibling = sibling.previousSibling) {
        if (sibling.nodeType === Node.DOCUMENT_TYPE_NODE) continue;
        if (sibling.nodeName === el.nodeName) {
          id++;
          hasSiblings = true;
        }
      }
      var name = el.nodeName.toLowerCase();
      parts.unshift(hasSiblings ? name + '[' + (id + 1) + ']' : name);
    }
    return parts.length ? '/' + parts.join('/') : '';
  }

  function isSensitiveField(el) {
    if (!el) return false;
    var type = (el.type || '').toLowerCase();
    var name = (el.name || '').toLowerCase();
    var id = (el.id || '').toLowerCase();
    var autocomplete = (el.getAttribute && el.getAttribute('autocomplete') || '').toLowerCase();

    if (type === 'password') return true;
    if (name.includes('password') || id.includes('password') || name.includes('cvv') || id.includes('cvv') || name.includes('card') || id.includes('card')) return true;
    if (autocomplete.includes('cc-') || autocomplete.includes('current-password') || autocomplete.includes('new-password') || autocomplete.includes('one-time-code')) return true;
    return false;
  }

  // Event Listeners
  document.addEventListener('click', function(e) {
    var target = getElementTarget(e.target);
    var isInputOrCheck = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA');
    var anchor = e.target ? (e.target.closest ? e.target.closest('a') : null) : null;
    var href = anchor ? anchor.href : undefined;

    sendEvent('click', {
      target: target,
      checked: e.target ? e.target.checked : undefined,
      value: isInputOrCheck ? e.target.value : undefined,
      url: href
    });

    setTimeout(checkUrlChange, 150);
  }, true);

  document.addEventListener('dblclick', function(e) {
    var target = getElementTarget(e.target);
    sendEvent('dblclick', { target: target });
  }, true);

  document.addEventListener('input', function(e) {
    var el = e.target;
    if (window.__mbcMaskSensitive && isSensitiveField(el)) return;
    var target = getElementTarget(el);
    sendEvent('input', {
      target: target,
      value: el.value || '',
      checked: el.checked,
      selectedIndex: el.selectedIndex
    });
  }, true);

  document.addEventListener('change', function(e) {
    var el = e.target;
    if (window.__mbcMaskSensitive && isSensitiveField(el)) return;
    var target = getElementTarget(el);
    sendEvent('change', {
      target: target,
      value: el.value || '',
      checked: el.checked,
      selectedIndex: el.selectedIndex
    });
  }, true);

  document.addEventListener('keydown', function(e) {
    var isInput = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable);
    if (isInput && window.__mbcMaskSensitive && isSensitiveField(e.target)) return;
    if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;

    var target = getElementTarget(e.target);
    sendEvent('keydown', {
      target: target,
      key: e.key,
      value: isInput ? e.target.value : undefined,
      checked: e.target ? e.target.checked : undefined
    });
  }, true);

  var scrollTimeout = null;
  window.addEventListener('scroll', function() {
    if (scrollTimeout) clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(function() {
      sendEvent('scroll', { deltaX: window.scrollX, deltaY: window.scrollY });
    }, 80);
  }, true);
})();
`;

/**
 * Script injected into Slave browsers to resolve elements using multi-strategy fallbacks
 * and trigger events matching the Master command.
 */
export function generateSlaveExecutionScript(commandJsonString: string): string {
  return `
(function() {
  const command = ${commandJsonString};

  function findElement(target) {
    if (!target) return null;
    if (target.selector === 'body') return document.body;

    // Strategy 1: ID
    if (target.id) {
      const el = document.getElementById(target.id);
      if (el) return el;
    }

    // Strategy 2: Data attributes
    if (target.dataAttributes) {
      for (const [key, val] of Object.entries(target.dataAttributes)) {
        try {
          const el = document.querySelector(\`[\${key}="\${CSS.escape(val as string)}"]\`);
          if (el) return el;
        } catch (e) {}
      }
    }

    // Strategy 3: ARIA Label / Title / Placeholder
    if (target.ariaLabel) {
      try {
        const el = document.querySelector(\`[aria-label="\${CSS.escape(target.ariaLabel)}"]\`);
        if (el) return el;
      } catch (e) {}
    }
    if (target.placeholder) {
      try {
        const el = document.querySelector(\`[placeholder="\${CSS.escape(target.placeholder)}"]\`);
        if (el) return el;
      } catch (e) {}
    }
    if (target.title) {
      try {
        const el = document.querySelector(\`[title="\${CSS.escape(target.title)}"]\`);
        if (el) return el;
      } catch (e) {}
    }

    // Strategy 4: Name attribute
    if (target.name && target.tagName) {
      try {
        const el = document.querySelector(\`\${target.tagName}[name="\${CSS.escape(target.name)}"]\`);
        if (el) return el;
      } catch (e) {}
    }

    // Strategy 5: Role
    if (target.role) {
      try {
        const el = document.querySelector(\`[role="\${CSS.escape(target.role)}"]\`);
        if (el) return el;
      } catch (e) {}
    }

    // Strategy 6: TagName + Text Content Matching
    if (target.text && target.tagName) {
      try {
        const candidates = document.querySelectorAll(target.tagName);
        for (let i = 0; i < candidates.length; i++) {
          const cand = candidates[i];
          const candText = (cand.innerText || cand.textContent || '').trim();
          if (candText === target.text) {
            return cand;
          }
        }
      } catch (e) {}
    }

    // Strategy 7: CSS Selector
    if (target.selector) {
      try {
        const el = document.querySelector(target.selector);
        if (el) return el;
      } catch (e) {}
    }

    // Strategy 8: XPath
    if (target.xpath) {
      try {
        const result = document.evaluate(target.xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
        if (result && result.singleNodeValue) return result.singleNodeValue;
      } catch (e) {}
    }

    // Strategy 9: Coordinates fallback
    if (typeof target.x === 'number' && typeof target.y === 'number') {
      const el = document.elementFromPoint(target.x, target.y);
      if (el) return el;
    }

    return null;
  }

  function setInputValueNative(el, val) {
    if (!el || val === undefined) return;
    try {
      const prototype = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
      const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');
      if (descriptor && descriptor.set) {
        descriptor.set.call(el, val);
      } else {
        el.value = val;
      }
    } catch (e) {
      el.value = val;
    }
  }

  function setCheckedNative(el, checked) {
    if (!el || typeof checked !== 'boolean') return;
    try {
      const descriptor = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'checked');
      if (descriptor && descriptor.set) {
        descriptor.set.call(el, checked);
      } else {
        el.checked = checked;
      }
    } catch (e) {
      el.checked = checked;
    }
  }

  try {
    if (command.type === 'navigate' && command.url) {
      if (window.location.href !== command.url) {
        window.location.href = command.url;
      }
      return { success: true };
    }

    if (command.type === 'scroll') {
      window.scrollTo({
        left: command.deltaX || 0,
        top: command.deltaY || 0,
        behavior: 'smooth'
      });
      return { success: true };
    }

    const el = findElement(command.target);
    if (!el) {
      if (command.url && command.url.startsWith('http')) {
        if (window.location.href !== command.url) {
          window.location.href = command.url;
          return { success: true };
        }
      }
      return { success: false, error: 'Element not found by target strategies' };
    }

    switch (command.type) {
      case 'click':
        if (typeof command.checked === 'boolean' && (el.type === 'checkbox' || el.type === 'radio')) {
          setCheckedNative(el, command.checked);
        }
        el.focus && el.focus();
        el.click();
        if (command.url && command.url.startsWith('http')) {
          setTimeout(function() {
            if (window.location.href !== command.url) {
              window.location.href = command.url;
            }
          }, 200);
        }
        return { success: true };

      case 'dblclick':
        const dblEvent = new MouseEvent('dblclick', { bubbles: true, cancelable: true, view: window });
        el.dispatchEvent(dblEvent);
        return { success: true };

      case 'input':
      case 'change':
        if ('value' in el && typeof command.value === 'string') {
          setInputValueNative(el, command.value);
          if (typeof command.checked === 'boolean') setCheckedNative(el, command.checked);
          if (typeof command.selectedIndex === 'number' && el.tagName === 'SELECT') {
            el.selectedIndex = command.selectedIndex;
          }
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (el.isContentEditable && typeof command.value === 'string') {
          el.innerText = command.value;
        }
        return { success: true };

      case 'keydown':
        if (command.key === 'Enter') {
          if (el.form) {
            el.form.requestSubmit ? el.form.requestSubmit() : el.form.submit();
          } else {
            const enterEvent = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true });
            el.dispatchEvent(enterEvent);
          }
        } else {
          const keyEvent = new KeyboardEvent('keydown', { key: command.key, bubbles: true });
          el.dispatchEvent(keyEvent);
          if (command.value !== undefined && 'value' in el) {
            setInputValueNative(el, command.value);
            el.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }
        return { success: true };

      default:
        return { success: false, error: 'Unsupported command type ' + command.type };
    }
  } catch (err) {
    return { success: false, error: err.message || String(err) };
  }
})();
  `;
}
