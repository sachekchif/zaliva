import { handleSubmit, type Db } from '../../src/lib/api';
import { makeNotifier, type NotifyEnv } from '../../src/lib/notify';

export const onRequestPost: PagesFunction<{ DB: Db } & NotifyEnv> = ({ request, env, waitUntil }) => {
  const send = makeNotifier(env);
  // The customer gets their answer at once; the message to the owner finishes in the background.
  const notify = send && (async (text: string) => { waitUntil(send(text).catch((e) => console.error(String(e)))); });
  return handleSubmit(request, env.DB, notify);
};
