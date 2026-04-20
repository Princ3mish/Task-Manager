/**
 * task.service.js
 * Handles all localStorage persistence for tasks, archived tasks, and theme.
 */
angular.module('smartTaskManager')
  .service('TaskService', function () {

    var KEYS = {
      tasks:    'stm_tasks',
      archived: 'stm_archived',
      theme:    'stm_theme'
    };

    // ── Generic helpers ────────────────────────────────────────────────────

    function _load(key) {
      try {
        var raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        console.warn('TaskService: read error for key', key, e);
        return null;
      }
    }

    function _save(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
        console.warn('TaskService: write error for key', key, e);
      }
    }

    // ── Tasks ──────────────────────────────────────────────────────────────

    this.load = function ()        { return _load(KEYS.tasks)    || []; };
    this.save = function (tasks)   { _save(KEYS.tasks, tasks);          };

    // ── Archived tasks ─────────────────────────────────────────────────────

    this.loadArchived = function ()          { return _load(KEYS.archived) || []; };
    this.saveArchived = function (archived)  { _save(KEYS.archived, archived);    };

    // ── Theme ──────────────────────────────────────────────────────────────

    this.loadTheme = function ()        { return _load(KEYS.theme) || 'light'; };
    this.saveTheme = function (theme)   { _save(KEYS.theme, theme);             };

    // ── Utilities ──────────────────────────────────────────────────────────

    /** Generate a short unique ID. */
    this.generateId = function () {
      return Date.now().toString(36) + Math.random().toString(36).slice(2);
    };

    /** Build a blank task object with all fields initialised. */
    this.blankTask = function (id) {
      return {
        id:        id || this.generateId(),
        text:      '',
        priority:  'medium',
        dueDate:   '',
        notes:     '',
        subtasks:  [],
        completed: false,
        archived:  false,
        expanded:  false,
        editing:   false,
        editText:  ''
      };
    };

    /** Deep-clone a task (for duplicate). */
    this.cloneTask = function (task, newId) {
      var clone = JSON.parse(JSON.stringify(task));
      clone.id        = newId || this.generateId();
      clone.completed = false;
      clone.archived  = false;
      clone.expanded  = false;
      clone.editing   = false;
      clone.editText  = '';
      // Give subtasks fresh IDs
      clone.subtasks = (clone.subtasks || []).map(function (s) {
        return { id: newId + Math.random().toString(36).slice(2), text: s.text, done: false };
      });
      return clone;
    };
  });
