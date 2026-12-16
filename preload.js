'use strict';

const { contextBridge, ipcRenderer } = require('electron');

// The only bridge between the portal page and Electron. Deliberately tiny:
// the page can learn that an update is ready and ask to restart, and ask the
// main process for invoice search results (the database keys stay in main).
contextBridge.exposeInMainWorld('portalData', {
  commercialInvoices: ()=> ipcRenderer.invoke('invoices:commercial'),
  searchInvoices: (q)=> ipcRenderer.invoke('invoices:search', String(q || '').slice(0, 80)),
  invoicePayments: (p)=> ipcRenderer.invoke('invoices:payments', { numbers: (p && p.numbers) || [], names: (p && p.names) || [] }),
  staffSignIn: (phone)=> ipcRenderer.invoke('staff:signin', String(phone || '').slice(0, 20))
});
// Shared storage for the page (same shape as window.storage in Claude artifacts). Only exposed when this
// PC has NUrul_DB keys; otherwise the portal stays local-only, as before.
if(ipcRenderer.sendSync('kv:enabled')){
  contextBridge.exposeInMainWorld('storage', {
    get: (key)=> ipcRenderer.invoke('kv:get', String(key)),
    list: (prefix)=> ipcRenderer.invoke('kv:list', String(prefix)),
    set: (key, value)=> ipcRenderer.invoke('kv:set', String(key), String(value))
  });
}
contextBridge.exposeInMainWorld('portalUpdates', {
  onUpdateReady: (callback)=>{
    ipcRenderer.on('update:ready', (_event, info)=> callback(info));
  },
  restartToUpdate: ()=> ipcRenderer.invoke('update:restart')
});
contextBridge.exposeInMainWorld('portalZoom', {
  step: (dir)=> ipcRenderer.invoke('zoom:step', dir),
  reset: ()=> ipcRenderer.invoke('zoom:reset'),
  onChange: (callback)=>{
    ipcRenderer.on('zoom:changed', (_event, factor)=> callback(factor));
  }
});
