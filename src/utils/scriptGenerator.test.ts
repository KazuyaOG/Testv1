import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_VIDEO_CONFIG,
  generateDownloadWeightsScript,
  generateVideoScript,
  getModelPresetDefaults,
  getScriptFilename,
} from './scriptGenerator';

test('getScriptFilename returns web_ui.py for gradio and generate_video.py for cli', () => {
  assert.equal(getScriptFilename({ ...DEFAULT_VIDEO_CONFIG, interfaceMode: 'gradio' }), 'web_ui.py');
  assert.equal(getScriptFilename({ ...DEFAULT_VIDEO_CONFIG, interfaceMode: 'cli' }), 'generate_video.py');
});

test('generateDownloadWeightsScript targets video-models-vol for both models', () => {
  const wan = generateDownloadWeightsScript('wan22');
  assert.match(wan, /modal\.Volume\.from_name\("video-models-vol"/);
  assert.match(wan, /Wan-AI\/Wan2\.2-T2V-A14B-Diffusers/);

  const ltx = generateDownloadWeightsScript('ltx25');
  assert.match(ltx, /Lightricks\/LTX-2\.5/);
});

test('generateVideoScript embeds H200 Free Upgrade Active detection and omits ! on H100', () => {
  const script = generateVideoScript(DEFAULT_VIDEO_CONFIG);
  assert.match(script, /gpu="H100"/);
  assert.doesNotMatch(script, /gpu="H100!"/);
  assert.match(script, /torch\.cuda\.get_device_properties\(0\)\.total_memory > 100e9/);
  assert.match(script, /H200 Free Upgrade Active!/);
  assert.match(script, /scaledown_window=60/);
  assert.match(script, /enable_memory_snapshot=True/);
  assert.match(script, /tile_sample_min_width=512/);
  assert.match(script, /torch\.float8_e4m3fn/);
  assert.match(script, /sageattention/);
});

test('generateVideoScript switches cleanly between CLI and Gradio modes and LTX-2.5 presets', () => {
  const ltxDefaults = getModelPresetDefaults('ltx25');
  const cliScript = generateVideoScript({
    ...DEFAULT_VIDEO_CONFIG,
    ...ltxDefaults,
    interfaceMode: 'cli',
    gpu: 'B200+',
    tiledVae: false,
    autoShutdown: false,
    h200BatchBoost: false,
  });
  assert.match(cliScript, /@app\.local_entrypoint\(\)/);
  assert.doesNotMatch(cliScript, /gr\.mount_gradio_app/);
  assert.match(cliScript, /gpu="B200\+"/);
  assert.match(cliScript, /width: int = 1920/);
  assert.match(cliScript, /height: int = 1088/);
  assert.match(cliScript, /num_frames: int = 121/);
  assert.match(cliScript, /enable_memory_snapshot=True|snap=False/);
  assert.match(cliScript, /self\.default_batch_size = 1/);
});
