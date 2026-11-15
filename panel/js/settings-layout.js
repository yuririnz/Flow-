(function () {
  'use strict';

  var STORAGE_KEY = 'flow.settings.activeSection';
  var tabButtons = document.querySelectorAll('[data-settings-tab]');
  var sections = document.querySelectorAll('[data-settings-section]');
  var navigation = document.querySelector('.settings-navigation');
  var navigationIndicator = navigation ? navigation.querySelector('.settings-navigation-indicator') : null;
  var title = document.getElementById('settingsSectionTitle');
  var description = document.getElementById('settingsSectionDescription');
  var body = document.querySelector('.settings-body');
  var navigationIndicatorTimer = null;

  if (!tabButtons.length || !sections.length) {
    return;
  }

  function hasSection(name) {
    for (var i = 0; i < sections.length; i += 1) {
      if (sections[i].getAttribute('data-settings-section') === name) {
        return true;
      }
    }

    return false;
  }

  function getStoredSection() {
    try {
      return window.sessionStorage.getItem(STORAGE_KEY) || '';
    } catch (error) {
      return '';
    }
  }

  function storeSection(name) {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, name);
    } catch (error) {}
  }

  function updateNavigationIndicator(name) {
    if (!navigation || !navigationIndicator) {
      return;
    }

    var targetButton = null;
    var navItems = navigation.querySelectorAll('.settings-navigation-item[data-settings-tab]');
    var previousName = navigation.getAttribute('data-active-tab');
    var previousIndex = -1;
    var targetIndex = -1;

    for (var i = 0; i < navItems.length; i += 1) {
      var itemName = navItems[i].getAttribute('data-settings-tab');

      if (itemName === name) {
        targetButton = navItems[i];
        targetIndex = i;
      }

      if (itemName === previousName) {
        previousIndex = i;
      }
    }

    if (!targetButton) {
      navigation.classList.add('is-profile-active');

      if (navigationIndicatorTimer) {
        window.clearTimeout(navigationIndicatorTimer);
        navigationIndicatorTimer = null;
      }

      navigation.classList.remove('is-swiping-down', 'is-swiping-up');
      navigation.classList.add('is-ready');
      return;
    }

    navigation.classList.remove('is-profile-active');
    var targetY = targetButton.getBoundingClientRect().top - navigation.getBoundingClientRect().top;
    navigationIndicator.style.transform = 'translate3d(0, ' + targetY + 'px, 0)';

    if (navigation.classList.contains('is-ready') && previousIndex !== -1 && targetIndex !== previousIndex) {
      if (navigationIndicatorTimer) {
        window.clearTimeout(navigationIndicatorTimer);
      }

      navigation.classList.remove('is-swiping-down', 'is-swiping-up');
      void navigationIndicator.offsetWidth;
      navigation.classList.add(targetIndex > previousIndex ? 'is-swiping-down' : 'is-swiping-up');
      navigationIndicatorTimer = window.setTimeout(function () {
        navigation.classList.remove('is-swiping-down', 'is-swiping-up');
        navigationIndicatorTimer = null;
      }, 140);
    } else {
      navigation.classList.remove('is-swiping-down', 'is-swiping-up');
    }

    navigation.setAttribute('data-active-tab', name);
    navigation.classList.add('is-ready');
  }

  function activateSection(name, shouldFocus) {
    var activeSection = null;
    var firstMatchingButton = null;

    if (!hasSection(name)) {
      name = 'appearance';
    }

    for (var i = 0; i < sections.length; i += 1) {
      var sectionIsActive = sections[i].getAttribute('data-settings-section') === name;
      sections[i].classList.toggle('is-active', sectionIsActive);
      sections[i].setAttribute('aria-hidden', sectionIsActive ? 'false' : 'true');

      if (sectionIsActive) {
        activeSection = sections[i];
      }
    }

    for (var j = 0; j < tabButtons.length; j += 1) {
      var buttonIsActive = tabButtons[j].getAttribute('data-settings-tab') === name;
      tabButtons[j].classList.toggle('is-active', buttonIsActive);
      tabButtons[j].setAttribute('aria-selected', buttonIsActive ? 'true' : 'false');

      if (buttonIsActive && !firstMatchingButton) {
        firstMatchingButton = tabButtons[j];
      }
    }

    updateNavigationIndicator(name);

    if (activeSection) {
      var nextTitle = activeSection.getAttribute('data-settings-title') || 'Settings';
      var nextDescription = activeSection.getAttribute('data-settings-description') || '';

      if (title) {
        title.textContent = nextTitle;
      }

      if (description) {
        description.textContent = nextDescription;
      }

      document.title = 'Flow Settings - ' + nextTitle;

      if (window.FlowSettingsI18n && typeof window.FlowSettingsI18n.refreshSection === 'function') {
        window.FlowSettingsI18n.refreshSection(name);
      }
    }

    if (body) {
      body.scrollTop = 0;
    }

    storeSection(name);

    if (shouldFocus && firstMatchingButton && typeof firstMatchingButton.focus === 'function') {
      firstMatchingButton.focus();
    }
  }

  for (var i = 0; i < tabButtons.length; i += 1) {
    tabButtons[i].setAttribute('role', 'tab');

    tabButtons[i].addEventListener('click', function (event) {
      activateSection(event.currentTarget.getAttribute('data-settings-tab'), false);
    });

    tabButtons[i].addEventListener('keydown', function (event) {
      var key = event.key || event.keyCode;
      var currentName = event.currentTarget.getAttribute('data-settings-tab');
      var order = ['appearance', 'background', 'handles', 'flow-page', 'behavior', 'features', 'faq', 'profile'];
      var currentIndex = order.indexOf(currentName);
      var nextIndex = currentIndex;

      if (key === 'ArrowDown' || key === 'ArrowRight' || key === 40 || key === 39) {
        nextIndex = (currentIndex + 1) % order.length;
      } else if (key === 'ArrowUp' || key === 'ArrowLeft' || key === 38 || key === 37) {
        nextIndex = (currentIndex + order.length - 1) % order.length;
      } else {
        return;
      }

      event.preventDefault();
      activateSection(order[nextIndex], true);
    });
  }

  activateSection(getStoredSection() || 'appearance', false);
})();
