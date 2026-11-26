// The admin page's trust boundary, kept free of Forge imports so it can be tested. admin.js supplies the Jira lookup.
import { Invalid } from './operations.js';

// Jira's /mypermissions answer: only an explicit "havePermission: true" for ADMINISTER counts. Anything else fails closed.
export const hasAdminPermission = (body) => body?.permissions?.ADMINISTER?.havePermission === true;

// Wraps a resolver function: the admin check runs before it on every call; validation errors become plain messages.
export function adminOnly(fn, checkAdmin) {
  return async (req) => {
    await checkAdmin();
    try {
      return await fn(req.payload ?? {}, req.context);
    } catch (e) {
      if (e instanceof Invalid) throw new Error(e.message);
      throw e;
    }
  };
}
