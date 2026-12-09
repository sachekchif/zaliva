import { handleSubmit, type Db } from '../../src/lib/api';

export const onRequestPost: PagesFunction<{ DB: Db }> = ({ request, env }) => handleSubmit(request, env.DB);
