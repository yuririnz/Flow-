(function () {
  'use strict';

  var DISMISSED_ATTRIBUTE = 'data-flow-update-notice-hidden';
  var MAX_NOTICE_LENGTH = 240;

  function normalizedText(element) {
    return String(element.innerText || element.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function isUpdateNotice(element) {
    if (!element || element.nodeType !== 1 || element.hasAttribute(DISMISSED_ATTRIBUTE)) {
      return false;
    }

    var text = normalizedText(element);
    return text.length <= MAX_NOTICE_LENGTH &&
      text.indexOf('update available') !== -1 &&
      text.indexOf('details') !== -1 &&
      text.indexOf('remind me') !== -1;
  }

  function isSafeNoticeContainer(element) {
    if (!element || element === document.body || element === document.documentElement) {
      return false;
    }

    var flowPanel = document.getElementById('container');
    return !flowPanel || (element !== flowPanel && !element.contains(flowPanel));
  }

  function hasOpaqueBackground(element) {
    var style = window.getComputedStyle(element);
    if (style.backgroundImage && style.backgroundImage !== 'none') {
      return true;
    }

    var color = String(style.backgroundColor || '').replace(/\s+/g, '').toLowerCase();
    if (!color || color === 'transparent') {
      return false;
    }

    var alpha = color.match(/^rgba\([^,]+,[^,]+,[^,]+,([^)]+)\)$/);
    return !alpha || Number(alpha[1]) > 0;
  }

  function isBannerSized(element) {
    var rect = element.getBoundingClientRect();
    var viewportWidth = document.documentElement.clientWidth || window.innerWidth || 0;
    return rect.height > 0 && rect.height <= 40 && viewportWidth > 0 && rect.width >= viewportWidth * 0.7;
  }

  function hideUpdateNotice(root) {
    if (!root || !document.documentElement) {
      return;
    }

    var candidates = [];
    if (root.nodeType === 1) {
      candidates.push(root);
    }

    if (root.querySelectorAll) {
      var descendants = root.querySelectorAll('*');
      for (var i = 0; i < descendants.length; i++) {
        candidates.push(descendants[i]);
      }
    }

    var ancestor = root.nodeType === 1 ? root.parentElement : root.parentNode;
    while (ancestor && ancestor.nodeType === 1) {
      candidates.push(ancestor);
      if (ancestor === document.body) {
        break;
      }
      ancestor = ancestor.parentElement;
    }

    var textElement = null;
    var bestLength = Infinity;
    for (var j = 0; j < candidates.length; j++) {
      if (!isUpdateNotice(candidates[j])) {
        continue;
      }

      var length = normalizedText(candidates[j]).length;
      if (length < bestLength) {
        textElement = candidates[j];
        bestLength = length;
      }
    }

    if (!textElement) {
      return;
    }

    var noticeContainer = textElement;
    var ancestor = textElement;
    var safeFallback = null;
    while (ancestor && ancestor !== document.body) {
      if (isSafeNoticeContainer(ancestor) && isUpdateNotice(ancestor)) {
        safeFallback = ancestor;
        if (hasOpaqueBackground(ancestor) || isBannerSized(ancestor)) {
          noticeContainer = ancestor;
          break;
        }
      }
      ancestor = ancestor.parentElement;
    }

    if (noticeContainer === textElement && safeFallback && safeFallback !== textElement) {
      noticeContainer = safeFallback;
    } else if (noticeContainer === textElement && isSafeNoticeContainer(textElement.parentElement) && isUpdateNotice(textElement.parentElement)) {
      noticeContainer = textElement.parentElement;
    }

    if (isSafeNoticeContainer(noticeContainer)) {
      noticeContainer.setAttribute(DISMISSED_ATTRIBUTE, 'true');
      noticeContainer.setAttribute('aria-hidden', 'true');
      noticeContainer.style.setProperty('display', 'none', 'important');
    }
  }

  function inspectMutations(records) {
    for (var i = 0; i < records.length; i++) {
      var record = records[i];
      if (record.type === 'characterData') {
        hideUpdateNotice(record.target.parentNode);
        continue;
      }

      for (var j = 0; j < record.addedNodes.length; j++) {
        hideUpdateNotice(record.addedNodes[j]);
      }
    }
  }

  hideUpdateNotice(document.documentElement);

  if (window.MutationObserver && document.documentElement) {
    var observer = new MutationObserver(inspectMutations);
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }
})();
