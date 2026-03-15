"""Wrapper that patches asyncio for Python 3.12+ compatibility before running opentrons.simulate."""
import sys
import asyncio

# opentrons uses asyncio.get_child_watcher() which was removed in Python 3.12
if not hasattr(asyncio, 'get_child_watcher'):
    class _StubChildWatcher:
        def attach_loop(self, loop): pass
        def close(self): pass
        def is_active(self): return False
        def add_child_handler(self, pid, callback, *args): pass
        def remove_child_handler(self, pid): return False

    _stub = _StubChildWatcher()
    asyncio.get_child_watcher = lambda: _stub
    asyncio.set_child_watcher = lambda w: None

if not hasattr(asyncio, 'SafeChildWatcher'):
    asyncio.SafeChildWatcher = type('SafeChildWatcher', (), {
        '__init__': lambda self: None,
        'attach_loop': lambda self, loop: None,
        'close': lambda self: None,
    })

# Now run the actual simulator
from opentrons.simulate import main
sys.exit(main())
