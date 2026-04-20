/**
 * app.module.js
 * Bootstraps the AngularJS application and registers shared directives.
 */
angular.module('smartTaskManager', [])

  /** Auto-focus an element when the bound expression becomes truthy. */
  .directive('autoFocus', ['$timeout', function ($timeout) {
    return {
      restrict: 'A',
      scope: { autoFocus: '=' },
      link: function (scope, element) {
        scope.$watch('autoFocus', function (val) {
          if (val) $timeout(function () { element[0].focus(); }, 50);
        });
      }
    };
  }])

  /**
   * stmDraggable / stmDropzone — minimal drag-and-drop reordering.
   * Stores the dragged task id on the dataTransfer object and lets the
   * controller swap positions on drop.
   */
  .directive('stmDraggable', function () {
    return {
      restrict: 'A',
      link: function (scope, element, attrs) {
        element[0].setAttribute('draggable', 'true');
        element[0].addEventListener('dragstart', function (e) {
          e.dataTransfer.setData('text/plain', attrs.stmDraggable);
          element[0].classList.add('dragging');
        });
        element[0].addEventListener('dragend', function () {
          element[0].classList.remove('dragging');
        });
      }
    };
  })

  .directive('stmDropzone', function () {
    return {
      restrict: 'A',
      link: function (scope, element, attrs) {
        element[0].addEventListener('dragover', function (e) {
          e.preventDefault();
          element[0].classList.add('drag-over');
        });
        element[0].addEventListener('dragleave', function () {
          element[0].classList.remove('drag-over');
        });
        element[0].addEventListener('drop', function (e) {
          e.preventDefault();
          element[0].classList.remove('drag-over');
          var draggedId = e.dataTransfer.getData('text/plain');
          var targetId  = attrs.stmDropzone;
          if (draggedId !== targetId) {
            scope.$apply(function () {
              scope.$eval(attrs.onDrop, { draggedId: draggedId, targetId: targetId });
            });
          }
        });
      }
    };
  });
