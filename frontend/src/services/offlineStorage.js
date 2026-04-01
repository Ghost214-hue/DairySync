// IndexedDB setup for offline support
const DB_NAME = 'FarmManagerDB';
const DB_VERSION = 1;
const STORES = {
  milkRecords: 'milkRecords',
  healthRecords: 'healthRecords',
  tasks: 'tasks',
  feedConsumption: 'feedConsumption',
  syncQueue: 'syncQueue'
};

let db = null;

// Initialize IndexedDB
export const initDB = () => {
  return new Promise((resolve, reject) => {
    if (db) {
      resolve(db);
      return;
    }
    
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onerror = (event) => {
      console.error('IndexedDB error:', event);
      reject('Error opening database');
    };
    
    request.onsuccess = (event) => {
      db = event.target.result;
      resolve(db);
    };
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      
      // Create stores if they don't exist
      if (!db.objectStoreNames.contains(STORES.milkRecords)) {
        const milkStore = db.createObjectStore(STORES.milkRecords, { keyPath: 'id', autoIncrement: true });
        milkStore.createIndex('session_date', 'session_date', { unique: false });
        milkStore.createIndex('synced', 'synced', { unique: false });
      }
      
      if (!db.objectStoreNames.contains(STORES.healthRecords)) {
        const healthStore = db.createObjectStore(STORES.healthRecords, { keyPath: 'id', autoIncrement: true });
        healthStore.createIndex('record_date', 'record_date', { unique: false });
        healthStore.createIndex('synced', 'synced', { unique: false });
      }
      
      if (!db.objectStoreNames.contains(STORES.tasks)) {
        const tasksStore = db.createObjectStore(STORES.tasks, { keyPath: 'id', autoIncrement: true });
        tasksStore.createIndex('due_date', 'due_date', { unique: false });
        tasksStore.createIndex('completed', 'completed', { unique: false });
      }
      
      if (!db.objectStoreNames.contains(STORES.feedConsumption)) {
        const feedStore = db.createObjectStore(STORES.feedConsumption, { keyPath: 'id', autoIncrement: true });
        feedStore.createIndex('consumption_date', 'consumption_date', { unique: false });
        feedStore.createIndex('synced', 'synced', { unique: false });
      }
      
      if (!db.objectStoreNames.contains(STORES.syncQueue)) {
        const syncStore = db.createObjectStore(STORES.syncQueue, { keyPath: 'id', autoIncrement: true });
        syncStore.createIndex('created_at', 'created_at', { unique: false });
        syncStore.createIndex('retry_count', 'retry_count', { unique: false });
      }
    };
  });
};

// Add a record to offline storage
export const addOfflineRecord = async (storeName, data) => {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);
    
    const record = {
      ...data,
      synced: false,
      created_at: new Date().toISOString(),
      local_id: Date.now() + Math.random()
    };
    
    const request = store.add(record);
    
    request.onsuccess = () => {
      // Also add to sync queue
      addToSyncQueue(storeName, record).then(() => resolve(request.result));
      request.onerror = () => reject(request.error);
    };
    request.onerror = () => reject(request.error);
  });
};

// Add to sync queue
export const addToSyncQueue = async (storeName, data) => {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([STORES.syncQueue], 'readwrite');
    const store = transaction.objectStore(STORES.syncQueue);
    
    const queueItem = {
      store_name: storeName,
      data: data,
      created_at: new Date().toISOString(),
      retry_count: 0,
      status: 'pending'
    };
    
    const request = store.add(queueItem);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

// Get all unsynced records from a store
export const getUnsyncedRecords = async (storeName) => {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([storeName], 'readonly');
    const store = transaction.objectStore(storeName);
    const index = store.index('synced');
    const request = index.getAll(false);
    
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

// Mark a record as synced
export const markAsSynced = async (storeName, id) => {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.get(id);
    
    request.onsuccess = () => {
      const record = request.result;
      if (record) {
        record.synced = true;
        record.synced_at = new Date().toISOString();
        const updateRequest = store.put(record);
        updateRequest.onsuccess = () => resolve();
        updateRequest.onerror = () => reject(updateRequest.error);
      } else {
        resolve();
      }
    };
    request.onerror = () => reject(request.error);
  });
};

// Sync all pending data with server
export const syncWithServer = async () => {
  const database = await initDB();
  const syncQueue = await new Promise((resolve, reject) => {
    const transaction = database.transaction([STORES.syncQueue], 'readonly');
    const store = transaction.objectStore(STORES.syncQueue);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  
  for (const item of syncQueue) {
    try {
      // Attempt to send to server
      const response = await fetch('/api/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(item.data)
      });
      
      if (response.ok) {
        // Remove from sync queue
        const deleteTransaction = database.transaction([STORES.syncQueue], 'readwrite');
        const deleteStore = deleteTransaction.objectStore(STORES.syncQueue);
        deleteStore.delete(item.id);
        
        // Mark as synced in original store
        await markAsSynced(item.store_name, item.data.local_id);
      } else if (item.retry_count < 3) {
        // Increment retry count
        item.retry_count++;
        const updateTransaction = database.transaction([STORES.syncQueue], 'readwrite');
        const updateStore = updateTransaction.objectStore(STORES.syncQueue);
        updateStore.put(item);
      }
    } catch (error) {
      console.error('Sync failed for item:', item.id, error);
    }
  }
};

// Check if online
export const isOnline = () => {
  return navigator.onLine;
};

// Setup online/offline event listeners
export const setupOfflineSync = () => {
  window.addEventListener('online', () => {
    console.log('Back online, syncing data...');
    syncWithServer();
  });
  
  window.addEventListener('offline', () => {
    console.log('Offline mode activated');
  });
};