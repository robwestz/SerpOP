/**
 * Tests for API Client and Request Cancellation
 */

import { RequestManager } from '../client';

describe('RequestManager', () => {
  let manager: RequestManager;

  beforeEach(() => {
    manager = new RequestManager();
  });

  describe('createController', () => {
    it('should create a new AbortController', () => {
      const controller = manager.createController('test-request');

      expect(controller).toBeInstanceOf(AbortController);
      expect(controller.signal.aborted).toBe(false);
    });

    it('should cancel existing controller with same key', () => {
      const controller1 = manager.createController('test-request');
      const controller2 = manager.createController('test-request');

      expect(controller1.signal.aborted).toBe(true);
      expect(controller2.signal.aborted).toBe(false);
    });

    it('should store controller by key', () => {
      manager.createController('test-request');

      expect(manager.isActive('test-request')).toBe(true);
    });
  });

  describe('getController', () => {
    it('should return existing controller', () => {
      const controller1 = manager.createController('test-request');
      const controller2 = manager.getController('test-request');

      expect(controller1).toBe(controller2);
    });

    it('should create new controller if not exists', () => {
      const controller = manager.getController('new-request');

      expect(controller).toBeInstanceOf(AbortController);
      expect(manager.isActive('new-request')).toBe(true);
    });
  });

  describe('cancelRequest', () => {
    it('should cancel specific request', () => {
      const controller = manager.createController('test-request');

      manager.cancelRequest('test-request');

      expect(controller.signal.aborted).toBe(true);
      expect(manager.isActive('test-request')).toBe(false);
    });

    it('should do nothing if request does not exist', () => {
      expect(() => {
        manager.cancelRequest('non-existent');
      }).not.toThrow();
    });

    it('should remove controller from storage', () => {
      manager.createController('test-request');
      expect(manager.getActiveCount()).toBe(1);

      manager.cancelRequest('test-request');
      expect(manager.getActiveCount()).toBe(0);
    });
  });

  describe('cancelAll', () => {
    it('should cancel all active requests', () => {
      const controller1 = manager.createController('request-1');
      const controller2 = manager.createController('request-2');
      const controller3 = manager.createController('request-3');

      manager.cancelAll();

      expect(controller1.signal.aborted).toBe(true);
      expect(controller2.signal.aborted).toBe(true);
      expect(controller3.signal.aborted).toBe(true);
      expect(manager.getActiveCount()).toBe(0);
    });

    it('should clear all controllers', () => {
      manager.createController('request-1');
      manager.createController('request-2');

      expect(manager.getActiveCount()).toBe(2);

      manager.cancelAll();
      expect(manager.getActiveCount()).toBe(0);
    });
  });

  describe('removeController', () => {
    it('should remove controller without cancelling', () => {
      const controller = manager.createController('test-request');

      manager.removeController('test-request');

      expect(controller.signal.aborted).toBe(false);
      expect(manager.isActive('test-request')).toBe(false);
    });
  });

  describe('getActiveCount', () => {
    it('should return number of active requests', () => {
      expect(manager.getActiveCount()).toBe(0);

      manager.createController('request-1');
      expect(manager.getActiveCount()).toBe(1);

      manager.createController('request-2');
      expect(manager.getActiveCount()).toBe(2);

      manager.cancelRequest('request-1');
      expect(manager.getActiveCount()).toBe(1);
    });
  });

  describe('isActive', () => {
    it('should return true for active requests', () => {
      manager.createController('test-request');

      expect(manager.isActive('test-request')).toBe(true);
    });

    it('should return false for inactive requests', () => {
      expect(manager.isActive('non-existent')).toBe(false);
    });

    it('should return false after cancellation', () => {
      manager.createController('test-request');
      manager.cancelRequest('test-request');

      expect(manager.isActive('test-request')).toBe(false);
    });
  });

  describe('integration scenarios', () => {
    it('should handle multiple requests with same key', () => {
      const controller1 = manager.createController('search');
      const controller2 = manager.createController('search');
      const controller3 = manager.createController('search');

      expect(controller1.signal.aborted).toBe(true);
      expect(controller2.signal.aborted).toBe(true);
      expect(controller3.signal.aborted).toBe(false);
      expect(manager.getActiveCount()).toBe(1);
    });

    it('should handle concurrent requests', () => {
      const controller1 = manager.createController('request-1');
      const controller2 = manager.createController('request-2');
      const controller3 = manager.createController('request-3');

      expect(manager.getActiveCount()).toBe(3);

      manager.cancelRequest('request-2');

      expect(controller1.signal.aborted).toBe(false);
      expect(controller2.signal.aborted).toBe(true);
      expect(controller3.signal.aborted).toBe(false);
      expect(manager.getActiveCount()).toBe(2);
    });

    it('should allow reusing cancelled request keys', () => {
      const controller1 = manager.createController('test');
      manager.cancelRequest('test');

      const controller2 = manager.createController('test');

      expect(controller1).not.toBe(controller2);
      expect(controller1.signal.aborted).toBe(true);
      expect(controller2.signal.aborted).toBe(false);
    });

    it('should handle rapid creation and cancellation', () => {
      for (let i = 0; i < 100; i++) {
        manager.createController(`request-${i}`);
      }

      expect(manager.getActiveCount()).toBe(100);

      manager.cancelAll();
      expect(manager.getActiveCount()).toBe(0);
    });
  });
});

describe('Request Cancellation Integration', () => {
  it('should abort fetch request when controller is cancelled', async () => {
    const manager = new RequestManager();
    const controller = manager.createController('fetch-test');

    const fetchPromise = new Promise((resolve, reject) => {
      controller.signal.addEventListener('abort', () => {
        reject(new Error('Request aborted'));
      });

      setTimeout(() => {
        resolve('success');
      }, 1000);
    });

    // Cancel immediately
    manager.cancelRequest('fetch-test');

    await expect(fetchPromise).rejects.toThrow('Request aborted');
  });

  it('should handle multiple abort listeners', () => {
    const manager = new RequestManager();
    const controller = manager.createController('test');

    const listener1 = jest.fn();
    const listener2 = jest.fn();

    controller.signal.addEventListener('abort', listener1);
    controller.signal.addEventListener('abort', listener2);

    manager.cancelRequest('test');

    expect(listener1).toHaveBeenCalled();
    expect(listener2).toHaveBeenCalled();
  });
});
