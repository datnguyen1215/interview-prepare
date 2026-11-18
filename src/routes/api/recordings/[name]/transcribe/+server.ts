import { error } from '@sveltejs/kit';
import { recordingWav, saveTranscript } from '#lib/server/recordings.js';
import { transcribe } from '#lib/server/stt.js';
import type { RequestHandler } from './$types';

const log = (...args: unknown[]) => console.log(new Date().toISOString(), '[api/recordings/transcribe]', ...args);

export const POST: RequestHandler = async ({ params }) => {
	const t0 = Date.now();
	log('start', params.name);
	let text: string;
	try {
		text = await transcribe(await recordingWav(params.name));
	} catch (e) {
		log('failed', { name: params.name, ms: Date.now() - t0, error: String(e) });
		error(502, `transcribe failed: ${e instanceof Error ? e.message : e}`);
	}
	if (!text) error(422, `no speech found in ${params.name}`);
	saveTranscript(params.name, text);
	log('done', { name: params.name, ms: Date.now() - t0, chars: text.length });
	return new Response(null, { status: 201 });
};
