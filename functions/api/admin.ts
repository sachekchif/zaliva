import { handleAdmin, type Db } from '../../src/lib/api';

export const onRequest: PagesFunction<{ DB: Db; ADMIN_KEY?: string }> = ({ request, env }) => handleAdmin(request, env.DB, env.ADMIN_KEY);
