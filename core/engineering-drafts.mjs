import {accountStoragePrefix, verifiedAccount} from './account-storage.js';

// Как в рабочих тетрадях Python, автономная вкладка не получает работу аккаунта.
// Старые локальные материалы остаются только в режиме предпросмотра.
export function engineeringDrafts(released) {
  const identity = verifiedAccount();
  const sessionOnly = released && !identity;
  const prefix = !released ? '' : (identity ? accountStoragePrefix(identity.accountId) : '') +
    'akronikl:it-nexus:engineering:v1:';
  const area = () => {
    if (verifiedAccount() !== identity) throw Error('ENGINEERING_ACCOUNT_CHANGED');
    return sessionOnly ? globalThis.sessionStorage : globalThis.localStorage;
  };
  return {
    sessionOnly,
    getItem: key => area().getItem(prefix + key),
    setItem: (key, value) => area().setItem(prefix + key, value),
  };
}
