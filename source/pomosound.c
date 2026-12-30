// Plays short WAV files at once and mixes them. Usage: pomosound.exe <folder>; every line on stdin is a file name in that folder.
// Files are 44100 Hz, mono, 16 bit, written by sound.js. The audio device is open only while something plays and a few
// seconds after, so quick presses have no delay and an idle plugin never keeps the PC awake.
// Build: python3 -m ziglang cc -target x86_64-windows-gnu -Os -s -municode -o pomosound.exe pomosound.c -lwinmm
#include <windows.h>
#include <mmsystem.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define RATE 44100
#define FRAMES 441          // 10 ms
#define BUFFERS 5
#define MAX_FILES 128
#define MAX_VOICES 16
#define KEEP_OPEN 300       // buffers of silence before the device is closed: 3 s

static struct { char name[64]; short *pcm; int len; } files[MAX_FILES];
static int count = 0;
static struct { const short *pcm; int len, pos; } voices[MAX_VOICES];
static CRITICAL_SECTION lock;
static HANDLE wake, done;

static int load(const wchar_t *dir, const char *name) {
    for (int i = 0; i < count; i++) if (!strcmp(files[i].name, name)) return i;
    if (count == MAX_FILES || strlen(name) > 63 || strpbrk(name, "\\/:")) return -1;
    wchar_t path[1024];
    int w = _snwprintf(path, 1023, L"%ls\\%hs", dir, name);
    if (w < 0 || w >= 1023) return -1;
    FILE *f = _wfopen(path, L"rb");
    if (!f) return -1;
    fseek(f, 0, SEEK_END); long n = ftell(f) - 44; fseek(f, 44, SEEK_SET);
    short *d = n > 0 ? malloc(n) : NULL;
    if (d && fread(d, 1, n, f) != (size_t)n) { free(d); d = NULL; }
    fclose(f);
    if (!d) return -1;
    strcpy(files[count].name, name); files[count].pcm = d; files[count].len = n / 2;
    return count++;
}

static int mix(short *out) { // returns 0 when nothing plays
    int busy = 0, sum[FRAMES] = {0};
    EnterCriticalSection(&lock);
    for (int v = 0; v < MAX_VOICES; v++) {
        if (!voices[v].pcm) continue;
        busy = 1;
        for (int i = 0; i < FRAMES && voices[v].pos < voices[v].len; i++) sum[i] += voices[v].pcm[voices[v].pos++];
        if (voices[v].pos >= voices[v].len) voices[v].pcm = NULL;
    }
    LeaveCriticalSection(&lock);
    for (int i = 0; i < FRAMES; i++) out[i] = sum[i] > 32767 ? 32767 : sum[i] < -32768 ? -32768 : sum[i];
    return busy;
}

static DWORD WINAPI player(LPVOID arg) {
    (void)arg;
    static short data[BUFFERS][FRAMES];
    for (;;) {
        WaitForSingleObject(wake, INFINITE);
        WAVEFORMATEX f = { WAVE_FORMAT_PCM, 1, RATE, RATE * 2, 2, 16, 0 };
        HWAVEOUT dev;
        MMRESULT r = waveOutOpen(&dev, WAVE_MAPPER, &f, (DWORD_PTR)done, 0, CALLBACK_EVENT);
        if (r != MMSYSERR_NOERROR) {
            printf("fail device %u\n", r); fflush(stdout);
            EnterCriticalSection(&lock); memset(voices, 0, sizeof voices); LeaveCriticalSection(&lock);
            continue;
        }
        WAVEHDR h[BUFFERS]; memset(h, 0, sizeof h);
        for (int i = 0; i < BUFFERS; i++) { h[i].lpData = (LPSTR)data[i]; h[i].dwBufferLength = FRAMES * 2; waveOutPrepareHeader(dev, &h[i], sizeof h[i]); h[i].dwFlags |= WHDR_DONE; }
        int quiet = 0, lost = 0;
        while (quiet < KEEP_OPEN && !lost) {
            for (int i = 0; i < BUFFERS; i++) if (h[i].dwFlags & WHDR_DONE) {
                quiet = mix(data[i]) ? 0 : quiet + 1;
                h[i].dwFlags &= ~WHDR_DONE;
                if (waveOutWrite(dev, &h[i], sizeof h[i]) != MMSYSERR_NOERROR) { lost = 1; break; } // device unplugged
            }
            if (!lost && WaitForSingleObject(done, 1000) == WAIT_TIMEOUT) lost = 1;
        }
        waveOutReset(dev);
        for (int i = 0; i < BUFFERS; i++) waveOutUnprepareHeader(dev, &h[i], sizeof h[i]);
        waveOutClose(dev);
        EnterCriticalSection(&lock); // a press that came while the device was closing
        for (int v = 0; v < MAX_VOICES; v++) if (voices[v].pcm) { if (lost) voices[v].pcm = NULL; else SetEvent(wake); }
        LeaveCriticalSection(&lock);
    }
}

int wmain(int argc, wchar_t **argv) {
    if (argc < 2) return 2;
    InitializeCriticalSection(&lock);
    wake = CreateEventW(NULL, FALSE, FALSE, NULL);
    done = CreateEventW(NULL, FALSE, FALSE, NULL);
    CreateThread(NULL, 0, player, NULL, 0, NULL);
    char line[128];
    while (fgets(line, sizeof line, stdin)) {
        line[strcspn(line, "\r\n")] = 0;
        if (!line[0]) continue;
        int i = load(argv[1], line);
        if (i >= 0) {
            EnterCriticalSection(&lock);
            int v = 0; while (v < MAX_VOICES - 1 && voices[v].pcm) v++;
            voices[v].pcm = files[i].pcm; voices[v].len = files[i].len; voices[v].pos = 0;
            LeaveCriticalSection(&lock);
            SetEvent(wake);
        }
        printf("%s %s\n", i >= 0 ? "ok" : "fail", line); fflush(stdout);
    }
    return 0;
}
