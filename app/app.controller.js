/**
 * app.controller.js
 * Main controller — task CRUD, subtasks, notes, archive, drag-drop,
 * filtering/sorting/searching, theme toggle, and stats.
 */
angular.module('smartTaskManager')
  .controller('TaskController', ['TaskService', '$timeout', function (TaskService, $timeout) {

    var vm = this;

    // ── Priority sort weight ───────────────────────────────────────────────
    var PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

    // ── Initial state ──────────────────────────────────────────────────────
    vm.tasks          = TaskService.load();
    vm.archived       = TaskService.loadArchived();
    vm.theme          = TaskService.loadTheme();          // 'light' | 'dark'
    vm.filter         = 'all';   // 'all'|'pending'|'completed'|'overdue'|'today'
    vm.priorityFilter = '';      // ''|'high'|'medium'|'low'
    vm.searchQuery    = '';
    vm.sortBy         = '';      // ''|'dueDate'|'priority'
    vm.showValidation = false;
    vm.showArchive    = false;   // toggle archive panel
    vm.newTask        = TaskService.blankTask();

    // Apply saved theme immediately
    _applyTheme(vm.theme);

    // ── Theme ──────────────────────────────────────────────────────────────

    vm.toggleTheme = function () {
      vm.theme = vm.theme === 'light' ? 'dark' : 'light';
      TaskService.saveTheme(vm.theme);
      _applyTheme(vm.theme);
    };

    function _applyTheme(t) {
      document.body.setAttribute('data-theme', t);
    }

    // ── Persistence ────────────────────────────────────────────────────────

    vm.saveTasks = function () {
      TaskService.save(vm.tasks);
    };

    function _saveArchived() {
      TaskService.saveArchived(vm.archived);
    }

    // ── Date helpers ───────────────────────────────────────────────────────

    function _today() {
      return new Date().toISOString().split('T')[0];
    }

    vm.isOverdue = function (task) {
      return !task.completed && task.dueDate && task.dueDate < _today();
    };

    vm.isDueToday = function (task) {
      return !task.completed && task.dueDate === _today();
    };

    // ── Add task ───────────────────────────────────────────────────────────

    vm.addTask = function () {
      vm.showValidation = true;
      if (!vm.newTask.text || !vm.newTask.text.trim()) return;

      var t        = TaskService.blankTask();
      t.text       = vm.newTask.text.trim();
      t.priority   = vm.newTask.priority;
      t.dueDate    = vm.newTask.dueDate;
      vm.tasks.push(t);

      vm.saveTasks();
      vm.newTask        = TaskService.blankTask();
      vm.showValidation = false;
    };

    // ── Delete task ────────────────────────────────────────────────────────

    vm.deleteTask = function (task) {
      if (!window.confirm('Delete "' + task.text + '"?')) return;
      _removeFromArray(vm.tasks, task);
      vm.saveTasks();
    };

    vm.deleteArchived = function (task) {
      if (!window.confirm('Permanently delete "' + task.text + '"?')) return;
      _removeFromArray(vm.archived, task);
      _saveArchived();
    };

    // ── Clear completed ────────────────────────────────────────────────────

    vm.clearCompleted = function () {
      if (!window.confirm('Remove all completed tasks?')) return;
      vm.tasks = vm.tasks.filter(function (t) { return !t.completed; });
      vm.saveTasks();
    };

    // ── Inline title editing ───────────────────────────────────────────────

    vm.startEdit = function (task) {
      task.editText = task.text;
      task.editing  = true;
    };

    vm.saveEdit = function (task) {
      if (!task.editing) return;
      var trimmed = (task.editText || '').trim();
      if (trimmed) task.text = trimmed;
      task.editing = false;
      vm.saveTasks();
    };

    vm.cancelEdit = function (task) {
      task.editing = false;
    };

    // ── Expand / collapse ──────────────────────────────────────────────────

    vm.toggleExpand = function (task) {
      task.expanded = !task.expanded;
    };

    // ── Notes ──────────────────────────────────────────────────────────────

    vm.saveNotes = function (task) {
      vm.saveTasks();
    };

    // ── Subtasks ───────────────────────────────────────────────────────────

    vm.addSubtask = function (task) {
      var text = (task._newSubtask || '').trim();
      if (!text) return;
      task.subtasks = task.subtasks || [];
      task.subtasks.push({
        id:   TaskService.generateId(),
        text: text,
        done: false
      });
      task._newSubtask = '';
      vm.saveTasks();
    };

    vm.removeSubtask = function (task, subtask) {
      _removeFromArray(task.subtasks, subtask);
      vm.saveTasks();
    };

    vm.subtaskProgress = function (task) {
      if (!task.subtasks || task.subtasks.length === 0) return null;
      var done = task.subtasks.filter(function (s) { return s.done; }).length;
      return { done: done, total: task.subtasks.length, pct: Math.round((done / task.subtasks.length) * 100) };
    };

    // ── Duplicate task ─────────────────────────────────────────────────────

    vm.duplicateTask = function (task) {
      var clone = TaskService.cloneTask(task);
      clone.text = task.text + ' (copy)';
      var idx = vm.tasks.indexOf(task);
      vm.tasks.splice(idx + 1, 0, clone);
      vm.saveTasks();
    };

    // ── Archive ────────────────────────────────────────────────────────────

    vm.archiveTask = function (task) {
      _removeFromArray(vm.tasks, task);
      task.archived = true;
      task.expanded = false;
      vm.archived.push(task);
      vm.saveTasks();
      _saveArchived();
    };

    vm.unarchiveTask = function (task) {
      _removeFromArray(vm.archived, task);
      task.archived = false;
      vm.tasks.push(task);
      vm.saveTasks();
      _saveArchived();
    };

    vm.toggleArchivePanel = function () {
      vm.showArchive = !vm.showArchive;
    };

    // ── Drag-and-drop reorder ──────────────────────────────────────────────

    vm.reorderTask = function (draggedId, targetId) {
      var list    = vm.tasks;
      var fromIdx = _indexById(list, draggedId);
      var toIdx   = _indexById(list, targetId);
      if (fromIdx === -1 || toIdx === -1) return;
      var item = list.splice(fromIdx, 1)[0];
      list.splice(toIdx, 0, item);
      vm.saveTasks();
    };

    // ── Filtering & searching ──────────────────────────────────────────────

    vm.setFilter = function (f) { vm.filter = f; };

    vm.filteredTasks = function () {
      var today = _today();

      var result = vm.tasks.filter(function (t) {
        if (t.archived) return false;

        // Status filter
        if (vm.filter === 'completed' && !t.completed)              return false;
        if (vm.filter === 'pending'   &&  t.completed)              return false;
        if (vm.filter === 'overdue'   && !vm.isOverdue(t))          return false;
        if (vm.filter === 'today'     && t.dueDate !== today)        return false;

        // Priority filter
        if (vm.priorityFilter && t.priority !== vm.priorityFilter)  return false;

        // Search
        if (vm.searchQuery) {
          var q = vm.searchQuery.toLowerCase();
          var inTitle = t.text.toLowerCase().indexOf(q) !== -1;
          var inNotes = (t.notes || '').toLowerCase().indexOf(q) !== -1;
          if (!inTitle && !inNotes) return false;
        }

        return true;
      });

      // Sort
      if (vm.sortBy === 'dueDate') {
        result.sort(function (a, b) {
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate < b.dueDate ? -1 : 1;
        });
      } else if (vm.sortBy === 'priority') {
        result.sort(function (a, b) {
          return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
        });
      }

      return result;
    };

    // ── Stats ──────────────────────────────────────────────────────────────

    vm.completedCount = function () {
      return vm.tasks.filter(function (t) { return t.completed && !t.archived; }).length;
    };

    vm.remainingCount = function () {
      return vm.tasks.filter(function (t) { return !t.completed && !t.archived; }).length;
    };

    vm.overdueCount = function () {
      var today = _today();
      return vm.tasks.filter(function (t) {
        return !t.completed && !t.archived && t.dueDate && t.dueDate < today;
      }).length;
    };

    // ── Private helpers ────────────────────────────────────────────────────

    function _removeFromArray(arr, item) {
      var idx = arr.indexOf(item);
      if (idx > -1) arr.splice(idx, 1);
    }

    function _indexById(arr, id) {
      for (var i = 0; i < arr.length; i++) {
        if (arr[i].id === id) return i;
      }
      return -1;
    }

  }]);
