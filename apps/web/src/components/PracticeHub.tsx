import {
  getLanguagePack,
  type CefrLevel,
  type CuratedScenario,
  type LanguageCode,
  type MaterialSubMode,
  type UserProfile,
} from '@fluency/shared';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  FileText,
  Flame,
  Loader2,
  MessageSquareQuote,
  Mic,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  api,
  type MaterialChunk,
  type MaterialSummary,
  type SessionRecord,
} from '../lib/api';

interface PracticeHubProps {
  user: UserProfile;
  onStartSession: (session: SessionRecord) => void;
  onUserUpdated?: (user: UserProfile) => void;
}

const LEVELS: Array<{ id: CefrLevel; label: string; next?: CefrLevel; nextLabel?: string }> = [
  { id: 'A1-A2', label: 'Beginner', next: 'B1-B2', nextLabel: 'Intermediate (B1–B2)' },
  { id: 'B1-B2', label: 'Intermediate', next: 'C1-C2', nextLabel: 'Advanced (C1–C2)' },
  { id: 'C1-C2', label: 'Advanced' },
];

const SUB_MODES: Array<{
  id: MaterialSubMode;
  title: string;
  desc: string;
  icon: typeof Mic;
}> = [
  {
    id: 'read_shadow',
    title: 'Read & Shadow',
    desc: 'Read a passage aloud; get feedback on pronunciation, pacing & stress.',
    icon: Mic,
  },
  {
    id: 'summarize_recall',
    title: 'Summarize & Recall',
    desc: 'Retell the section in your own words; build clarity & sentence flow.',
    icon: BookOpen,
  },
  {
    id: 'debate_roleplay',
    title: 'Debate & Roleplay',
    desc: 'Challenge the author or roleplay a character using target vocabulary.',
    icon: Flame,
  },
];

const SAMPLE_EXCERPTS: Record<LanguageCode, { title: string; text: string }> = {
  'en-US': {
    title: "The Cartographer's Fog",
    text: `Chapter 1 — The Cartographer's Fog

Every morning before the harbor bell struck six, Julian unrolled the brass-weighted charts across the oak table and traced the coastline that no longer matched the sea. Storms over the past decade had redrawn the shoals, swallowing old stone piers while lifting pale sandbars where deep water used to run. Yet the Harbor Guild still insisted on using the legacy maps, arguing that certainty on parchment kept captains calm even when the water proved otherwise.

"A map is a promise," Master Vance had told him during his apprenticeship, tapping the faded ink with a calloused knuckle. "Break the promise, and sailors hesitate. Hesitation costs ships."

Julian understood the fear behind those words, though he disagreed with the remedy. To him, clinging to an outdated chart was not steadiness—it was polite self-deception. Real confidence came from acknowledging the shifting tide and updating the line before dusk.`,
  },
  'fr-FR': {
    title: 'Le Café du Matin à Lyon',
    text: `Chapitre 1 — Le Café du Matin

Chaque matin à sept heures, Camille ouvre les volets en bois de sa petite librairie près de la Saône. L'air est frais, et l'odeur du pain chaud traverse la rue calme. Avant l'arrivée des premiers lecteurs, elle prépare un café allongé et choisit trois livres à poser sur la table en chêne.

« Un bon livre commence toujours par une conversation », aime-t-elle dire à son jeune apprenti, Léo. « Quand on lit à voix haute, les phrases deviennent vivantes. »`,
  },
  'ko-KR': {
    title: '연남동의 작은 서점 (The Small Bookstore in Yeonnam-dong)',
    text: `1장 — 비 오는 날의 서점

매일 아침 여덟 시가 되면 지수는 연남동 골목에 있는 작은 서점 문을 엽니다. 따뜻한 커피 향이 가게 안에 가득 차고, 창밖으로는 조용한 빗소리가 들립니다. 지수는 오늘 손님들에게 추천할 책 세 권을 나무 책상 위에 천천히 올려놓습니다.

"천천히 소리 내어 읽어 보면, 새로운 언어도 금방 친숙해져요." 지수가 웃으며 말했습니다.`,
  },
  'ja-JP': {
    title: '放課後のアニメ部 (After-School Anime Club)',
    text: `第1章 — 放課後の部室

放課後のチャイムが鳴ると、ハルカは急いで三階のアニメ部の部屋へ向かいます。窓からは夕焼けのオレンジ色の光が差し込み、机の上には新しいスケッチブックが置かれています。

「すごい！このキャラクターの表情、ほんとうに生き生きしてるね。」先輩のケンジが笑いながら言いました。「ことばも同じだよ。声に出してまねしてみると、ぐっと楽しくなるんだ。」`,
  },
  'nl-NL': {
    title: 'Sample Excerpt',
    text: 'Chapter 1\n\nA short reading excerpt for discussion.',
  },
};

export function PracticeHub({ user, onStartSession, onUserUpdated }: PracticeHubProps) {
  const [tab, setTab] = useState<'scenarios' | 'materials'>('scenarios');
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>(user.cefrLevel);
  const [scenarios, setScenarios] = useState<CuratedScenario[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [advancingLevel, setAdvancingLevel] = useState(false);

  const [materials, setMaterials] = useState<MaterialSummary[]>([]);
  const [selectedMaterial, setSelectedMaterial] = useState<MaterialSummary | null>(null);
  const [chunks, setChunks] = useState<MaterialChunk[]>([]);
  const [selectedChunkId, setSelectedChunkId] = useState<string>('');
  const [selectedSubMode, setSelectedSubMode] = useState<MaterialSubMode>('summarize_recall');

  const [uploadMode, setUploadMode] = useState<'file' | 'paste'>('file');
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [loadingPrep, setLoadingPrep] = useState(false);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedLevel(user.cefrLevel);
  }, [user.cefrLevel]);

  useEffect(() => {
    void api
      .getScenarios(user.targetLanguage, selectedLevel)
      .then((res) => setScenarios(res.scenarios))
      .catch(() => {});
  }, [user.targetLanguage, selectedLevel]);

  useEffect(() => {
    void api
      .getProgress()
      .then((res) => setCompletedIds(res.completedScenarioIds))
      .catch(() => {});
  }, []);

  const loadMaterials = async () => {
    try {
      const res = await api.listMaterials();
      setMaterials(res.materials);
    } catch {
      // ignore initial load error
    }
  };

  useEffect(() => {
    void loadMaterials();
  }, []);

  async function handleSelectLevel(level: CefrLevel) {
    setSelectedLevel(level);
    if (level !== user.cefrLevel) {
      try {
        const res = await api.updateProfile({ cefrLevel: level });
        onUserUpdated?.(res.user);
      } catch {
        // keep UI responsive even if background sync fails
      }
    }
  }

  async function handleToggleComplete(scenario: CuratedScenario) {
    const isCompleted = completedIds.includes(scenario.id);
    setTogglingId(scenario.id);
    try {
      const res = await api.setTopicCompleted(scenario.id, !isCompleted, scenario.language);
      setCompletedIds(res.completedScenarioIds);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update progress');
    } finally {
      setTogglingId(null);
    }
  }

  async function handleAdvanceLevel(nextLevel: CefrLevel) {
    setAdvancingLevel(true);
    try {
      const res = await api.updateProfile({ cefrLevel: nextLevel });
      setSelectedLevel(nextLevel);
      onUserUpdated?.(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to advance level');
    } finally {
      setAdvancingLevel(false);
    }
  }

  async function openMaterial(id: string) {
    setError('');
    try {
      const res = await api.getMaterial(id);
      setSelectedMaterial(res.material);
      setChunks(res.chunks);
      if (res.chunks[0]) {
        setSelectedChunkId(res.chunks[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load material');
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('language', user.targetLanguage);
      const res = await api.uploadMaterial(formData);
      await loadMaterials();
      setSelectedMaterial(res.material);
      setChunks(res.chunks);
      if (res.chunks[0]) setSelectedChunkId(res.chunks[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handlePasteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!pasteText.trim()) return;
    setError('');
    setUploading(true);
    try {
      const res = await api.pasteMaterial({
        title: pasteTitle.trim() || 'Reading Excerpt',
        pastedText: pasteText,
        language: user.targetLanguage,
      });
      setPasteTitle('');
      setPasteText('');
      await loadMaterials();
      setSelectedMaterial(res.material);
      setChunks(res.chunks);
      if (res.chunks[0]) setSelectedChunkId(res.chunks[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process text');
    } finally {
      setUploading(false);
    }
  }

  async function handleSelectChunk(chunk: MaterialChunk) {
    setSelectedChunkId(chunk.id);
    if (!chunk.prep_card && selectedMaterial) {
      setLoadingPrep(true);
      try {
        const res = await api.generateChunkPrep(selectedMaterial.id, chunk.id);
        setChunks((prev) =>
          prev.map((c) => (c.id === chunk.id ? { ...c, prep_card: res.prepCard } : c))
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to generate Prep Card');
      } finally {
        setLoadingPrep(false);
      }
    }
  }

  async function handleDeleteMaterial(id: string) {
    await api.deleteMaterial(id);
    if (selectedMaterial?.id === id) {
      setSelectedMaterial(null);
      setChunks([]);
    }
    await loadMaterials();
  }

  async function startScenario(scenarioId: string) {
    setError('');
    setStartingId(scenarioId);
    try {
      const res = await api.createScenarioSession(scenarioId);
      onStartSession(res.session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start scenario');
    } finally {
      setStartingId(null);
    }
  }

  async function startMaterialSession() {
    if (!selectedMaterial || !selectedChunkId) return;
    setError('');
    setStartingId('material');
    try {
      const res = await api.createMaterialSession({
        materialId: selectedMaterial.id,
        chunkId: selectedChunkId,
        subMode: selectedSubMode,
      });
      onStartSession(res.session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start session');
    } finally {
      setStartingId(null);
    }
  }

  const activeChunk = chunks.find((c) => c.id === selectedChunkId) ?? null;
  const activeLanguagePack = getLanguagePack(user.targetLanguage);
  const sampleExcerpt = SAMPLE_EXCERPTS[user.targetLanguage] ?? SAMPLE_EXCERPTS['en-US'];

  const completedInLevel = scenarios.filter((s) => completedIds.includes(s.id)).length;
  const totalInLevel = scenarios.length;
  const progressPct = totalInLevel > 0 ? Math.round((completedInLevel / totalInLevel) * 100) : 0;
  const upNextId = scenarios.find((s) => !completedIds.includes(s.id))?.id ?? null;
  const currentLevelMeta = LEVELS.find((l) => l.id === selectedLevel);
  const levelAllDone = totalInLevel > 0 && completedInLevel === totalInLevel;

  return (
    <div className="space-y-5 pb-10">
      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#EDE7DD]">
        <button
          type="button"
          onClick={() => setTab('scenarios')}
          className={`py-2.5 px-3 rounded-xl text-xs font-semibold transition cursor-pointer ${
            tab === 'scenarios' ? 'bg-white text-[#161513] shadow-xs' : 'text-[#5E5A54]'
          }`}
        >
          Guided Topics
        </button>
        <button
          type="button"
          onClick={() => setTab('materials')}
          className={`py-2.5 px-3 rounded-xl text-xs font-semibold transition cursor-pointer ${
            tab === 'materials' ? 'bg-white text-[#161513] shadow-xs' : 'text-[#5E5A54]'
          }`}
        >
          Bring Your Material
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      {tab === 'scenarios' && (
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-xl font-semibold">
                {activeLanguagePack.nativeName} Learning Path
              </h2>
              <p className="text-xs text-[#5E5A54] mt-0.5">
                Follow topics in order and mark each complete as you level up.
              </p>
            </div>
          </div>

          {/* Level Switcher Pills */}
          <div className="grid grid-cols-3 gap-1.5">
            {LEVELS.map((lvl) => {
              const active = selectedLevel === lvl.id;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => void handleSelectLevel(lvl.id)}
                  className={`rounded-xl border px-2.5 py-2 text-left transition cursor-pointer ${
                    active
                      ? 'border-[#161513] bg-[#161513] text-[#FAF8F5]'
                      : 'border-[#E6E0D6] bg-white text-[#5E5A54] hover:border-[#C9C1B4]'
                  }`}
                >
                  <div className="text-[10px] font-mono opacity-80">{lvl.id}</div>
                  <div className="text-xs font-semibold mt-0.5">{lvl.label}</div>
                </button>
              );
            })}
          </div>

          {/* Progress Bar Card */}
          <div className="rounded-2xl border border-[#E6E0D6] bg-white p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#161513]">
                {currentLevelMeta?.label} ({selectedLevel}) Progress
              </span>
              <span className="font-mono text-[#2B5B4E] font-semibold">
                {completedInLevel} / {totalInLevel} completed
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#F4F0EA] overflow-hidden">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full rounded-full bg-[#2B5B4E] transition-all duration-300"
              />
            </div>
          </div>

          {/* Advance to Next Level Banner */}
          {levelAllDone && currentLevelMeta?.next && (
            <div className="rounded-2xl border border-[#2B5B4E]/30 bg-[#2B5B4E]/8 p-4 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Trophy className="w-5 h-5 text-[#2B5B4E] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold text-[#161513]">
                    {currentLevelMeta.label} Complete!
                  </div>
                  <div className="text-xs text-[#2B5B4E] mt-0.5">
                    Ready for {currentLevelMeta.nextLabel}?
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleAdvanceLevel(currentLevelMeta.next!)}
                disabled={advancingLevel}
                className="shrink-0 px-3.5 py-2 rounded-xl bg-[#2B5B4E] hover:bg-[#224A3F] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <span>{advancingLevel ? 'Advancing...' : 'Advance'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Ordered Topic Cards */}
          <div className="space-y-3">
            {scenarios.map((scenario, idx) => {
              const completed = completedIds.includes(scenario.id);
              const isUpNext = scenario.id === upNextId;

              return (
                <div
                  key={scenario.id}
                  className={`rounded-2xl border p-4 shadow-2xs space-y-3 transition ${
                    completed
                      ? 'border-[#2B5B4E]/30 bg-[#2B5B4E]/[0.03]'
                      : isUpNext
                        ? 'border-[#D95D39] bg-white'
                        : 'border-[#E6E0D6] bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-semibold shrink-0 mt-0.5 ${
                          completed
                            ? 'bg-[#2B5B4E] text-white'
                            : isUpNext
                              ? 'bg-[#D95D39] text-white'
                              : 'bg-[#F4F0EA] text-[#5E5A54]'
                        }`}
                      >
                        {completed ? <Check className="w-3.5 h-3.5" /> : scenario.order ?? idx + 1}
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-medium text-[#2B5B4E]">
                            {scenario.category}
                          </span>
                          {isUpNext && !completed && (
                            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-[#D95D39]/12 text-[#D95D39] font-semibold">
                              Up Next
                            </span>
                          )}
                          {completed && (
                            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-[#2B5B4E]/12 text-[#2B5B4E] font-semibold">
                              Completed
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-semibold mt-1">{scenario.title}</h3>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[#5E5A54] leading-relaxed">{scenario.description}</p>

                  <div className="flex flex-wrap gap-1.5">
                    {scenario.targetVocab.map((term) => (
                      <span
                        key={term}
                        className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#FAF8F5] border border-[#E6E0D6] text-[#5E5A54]"
                      >
                        {term}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => startScenario(scenario.id)}
                      disabled={startingId !== null}
                      className="flex-1 py-2.5 rounded-xl bg-[#161513] hover:bg-[#2B2926] text-[#FAF8F5] text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
                    >
                      {startingId === scenario.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Mic className="w-4 h-4 text-[#D95D39]" />
                      )}
                      <span>
                        {startingId === scenario.id
                          ? 'Starting studio...'
                          : completed
                            ? 'Practice Again'
                            : 'Start Topic'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleToggleComplete(scenario)}
                      disabled={togglingId === scenario.id}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 ${
                        completed
                          ? 'border-[#2B5B4E] bg-[#2B5B4E]/10 text-[#2B5B4E]'
                          : 'border-[#E6E0D6] bg-[#FAF8F5] text-[#5E5A54] hover:border-[#2B5B4E] hover:text-[#2B5B4E]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{completed ? 'Done' : 'Mark Done'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'materials' && !selectedMaterial && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold">Bring Your Own Material</h2>
            <p className="text-xs text-[#5E5A54] mt-0.5">
              Upload a book or article (.pdf, .epub, .txt) or paste a chapter to generate a Prep
              Card and practice speaking about it.
            </p>
          </div>

          {/* Upload / Paste Card */}
          <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4 space-y-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setUploadMode('file')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  uploadMode === 'file' ? 'bg-[#161513] text-white' : 'bg-[#F4F0EA] text-[#5E5A54]'
                }`}
              >
                Upload File
              </button>
              <button
                type="button"
                onClick={() => setUploadMode('paste')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  uploadMode === 'paste' ? 'bg-[#161513] text-white' : 'bg-[#F4F0EA] text-[#5E5A54]'
                }`}
              >
                Paste Excerpt
              </button>
            </div>

            {uploadMode === 'file' ? (
              <label className="block rounded-2xl border-2 border-dashed border-[#D6CEC2] hover:border-[#D95D39] bg-[#FAF8F5] p-6 text-center cursor-pointer transition">
                <input
                  type="file"
                  accept=".pdf,.epub,.txt,.md"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="hidden"
                />
                {uploading ? (
                  <div className="flex flex-col items-center gap-2 text-xs text-[#5E5A54]">
                    <Loader2 className="w-6 h-6 animate-spin text-[#D95D39]" />
                    <span>Chunking chapters, indexing vectors &amp; building Prep Card...</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <Upload className="w-6 h-6 text-[#D95D39]" />
                    <div className="text-sm font-semibold">Tap to upload PDF, EPUB, or TXT</div>
                    <div className="text-[11px] text-[#6B665E]">Max 15 MB · Auto-chunked</div>
                  </div>
                )}
              </label>
            ) : (
              <form onSubmit={handlePasteSubmit} className="space-y-3">
                <input
                  type="text"
                  value={pasteTitle}
                  onChange={(e) => setPasteTitle(e.target.value)}
                  placeholder="Title (e.g. The Cartographer's Fog)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E0D6] bg-[#FAF8F5] text-xs focus:outline-none focus:border-[#D95D39]"
                />
                <textarea
                  rows={5}
                  required
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="Paste a book chapter, essay, or news article..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E0D6] bg-[#FAF8F5] text-xs leading-relaxed focus:outline-none focus:border-[#D95D39]"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPasteTitle(sampleExcerpt.title);
                      setPasteText(sampleExcerpt.text);
                    }}
                    className="text-xs font-medium text-[#2B5B4E] hover:underline cursor-pointer"
                  >
                    Load {activeLanguagePack.nativeName} sample
                  </button>
                  <button
                    type="submit"
                    disabled={uploading}
                    className="px-4 py-2.5 rounded-xl bg-[#D95D39] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {uploading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{uploading ? 'Processing...' : 'Create Prep Card'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Existing Library */}
          {materials.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#5E5A54]">
                Your Reading Library
              </h3>
              {materials.map((mat) => (
                <div
                  key={mat.id}
                  className="rounded-2xl border border-[#E6E0D6] bg-white p-3.5 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => openMaterial(mat.id)}
                    className="flex-1 text-left flex items-center gap-3 cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#F4F0EA] flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4 text-[#D95D39]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{mat.title}</div>
                      <div className="text-[11px] text-[#6B665E] font-mono">
                        {mat.source_type.toUpperCase()} · {mat.chunk_count} sections ·{' '}
                        {mat.word_count} words
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteMaterial(mat.id)}
                    title="Delete material"
                    className="p-2 text-[#8C857B] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openMaterial(mat.id)}
                    className="p-1.5 text-[#161513] cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Material Detail -> Prep Card -> Sub-Mode Launch */}
      {tab === 'materials' && selectedMaterial && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setSelectedMaterial(null);
                setChunks([]);
              }}
              className="text-xs font-semibold text-[#5E5A54] hover:text-[#161513] cursor-pointer"
            >
              ← All Materials
            </button>
            <span className="text-[11px] font-mono text-[#6B665E]">
              {chunks.length} section{chunks.length === 1 ? '' : 's'}
            </span>
          </div>

          <h2 className="text-xl font-semibold leading-snug">{selectedMaterial.title}</h2>

          <div className="rounded-2xl border border-[#E6E0D6] bg-[#FAF8F5] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              {selectedMaterial.source_language && (
                <span className="rounded-full bg-white border border-[#E6E0D6] px-2 py-1 font-mono text-[#5E5A54]">
                  Source · {selectedMaterial.source_language}
                </span>
              )}
              <span className="rounded-full bg-[#D95D39] px-2 py-1 font-mono font-semibold text-white">
                Practice · {activeLanguagePack.nativeName}
              </span>
            </div>
            <p className="text-xs text-[#5E5A54] leading-relaxed">
              The coach will guide you through the {activeLanguagePack.nativeName} passage sentence by sentence. Keep the original text available below for comparison.
            </p>
          </div>

          {/* Chapter Picker */}
          {chunks.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {chunks.map((chunk) => (
                <button
                  key={chunk.id}
                  type="button"
                  onClick={() => handleSelectChunk(chunk)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                    chunk.id === selectedChunkId
                      ? 'bg-[#161513] text-white border-[#161513]'
                      : 'bg-white text-[#5E5A54] border-[#E6E0D6]'
                  }`}
                >
                  {chunk.chapter_title}
                </button>
              ))}
            </div>
          )}

          {activeChunk && (
            <div className="space-y-2">
              <div className="rounded-2xl border border-[#2B5B4E]/30 bg-[#2B5B4E]/8 p-4 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#2B5B4E]">
                  Read &amp; Shadow Passage · {activeLanguagePack.nativeName}
                </div>
                <p className="whitespace-pre-wrap text-sm leading-7 text-[#161513]">{activeChunk.content}</p>
              </div>

              {activeChunk.source_content && (
                <div className="grid gap-2 md:grid-cols-2">
                  <details open className="rounded-2xl border border-[#E6E0D6] bg-white px-3.5 py-3">
                    <summary className="cursor-pointer text-xs font-semibold text-[#5E5A54]">
                      Original · {selectedMaterial.source_language ?? 'Source language'}
                    </summary>
                    <p className="mt-3 whitespace-pre-wrap text-xs leading-6 text-[#6B665E]">
                      {activeChunk.source_content}
                    </p>
                  </details>
                  <details open className="rounded-2xl border border-[#D95D39]/30 bg-[#D95D39]/[0.03] px-3.5 py-3">
                    <summary className="cursor-pointer text-xs font-semibold text-[#D95D39]">
                      Translation · {activeLanguagePack.nativeName}
                    </summary>
                    <p className="mt-3 whitespace-pre-wrap text-xs leading-6 text-[#161513]">
                      {activeChunk.content}
                    </p>
                  </details>
                </div>
              )}
            </div>
          )}

          {/* Pre-Session Prep Card */}
          {loadingPrep ? (
            <div className="rounded-2xl border border-[#E6E0D6] bg-white p-6 flex items-center justify-center gap-2 text-xs text-[#5E5A54]">
              <Loader2 className="w-4 h-4 animate-spin text-[#D95D39]" />
              <span>Generating Pre-Session Prep Card...</span>
            </div>
          ) : activeChunk?.prep_card ? (
            <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#D95D39]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Pre-Session Prep Card</span>
                </div>
                <span className="text-[11px] font-mono text-[#6B665E]">
                  {activeChunk.chapter_title}
                </span>
              </div>

              <p className="text-xs text-[#3E3B36] leading-relaxed">
                {activeChunk.prep_card.summary}
              </p>

              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#5E5A54] mb-2">
                  Key Vocabulary &amp; Idioms ({activeChunk.prep_card.vocabulary.length})
                </div>
                <div className="space-y-2">
                  {activeChunk.prep_card.vocabulary.map((v, i) => (
                    <div key={i} className="rounded-xl bg-[#FAF8F5] border border-[#EFE9DF] p-2.5">
                      <div className="flex items-baseline gap-2">
                        <span className="text-xs font-semibold text-[#161513]">{v.term}</span>
                        <span className="text-[10px] font-mono text-[#6B665E]">
                          {v.partOfSpeech}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#5E5A54] mt-0.5">{v.definition}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#5E5A54] mb-1.5">
                  <MessageSquareQuote className="w-3.5 h-3.5" />
                  <span>Warm-Up Discussion Questions</span>
                </div>
                <ul className="space-y-1.5 text-xs text-[#3E3B36]">
                  {activeChunk.prep_card.discussionQuestions.map((q, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="font-mono text-[#D95D39]">{i + 1}.</span>
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}

          {/* 3 Interactive Sub-Modes */}
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-[#5E5A54]">
              Choose Discussion Sub-Mode
            </div>
            {SUB_MODES.map((sub) => {
              const Icon = sub.icon;
              const active = selectedSubMode === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedSubMode(sub.id)}
                  className={`w-full text-left rounded-2xl border p-3.5 flex items-start gap-3 transition cursor-pointer ${
                    active
                      ? 'border-[#D95D39] bg-[#D95D39]/5'
                      : 'border-[#E6E0D6] bg-white hover:border-[#C9C1B4]'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      active ? 'bg-[#D95D39] text-white' : 'bg-[#F4F0EA] text-[#5E5A54]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{sub.title}</div>
                    <div className="text-xs text-[#5E5A54] mt-0.5">{sub.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={startMaterialSession}
            disabled={startingId !== null || !selectedChunkId}
            className="w-full py-3.5 rounded-2xl bg-[#161513] hover:bg-[#2B2926] text-[#FAF8F5] text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-60"
          >
            {startingId === 'material' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Mic className="w-4 h-4 text-[#D95D39]" />
            )}
            <span>
              {startingId === 'material'
                ? 'Connecting to Coach...'
                : 'Start Voice Coaching Session'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
