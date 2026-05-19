const fs = require('fs');

let code = fs.readFileSync('src/App.tsx', 'utf-8');

// Add setupStep state
code = code.replace(
  "const [activeTab, setActiveTab] = useState<'source' | 'prompt' | 'text' | 'style'>('source');",
  "const [activeTab, setActiveTab] = useState<'text' | 'style'>('text');\n  const [setupStep, setSetupStep] = useState(1);\n  const [canvasStyle, setCanvasStyle] = useState('default');\n  // To force setup overide: if (!aiImageBase64) setupStep will render setup"
);

// We need a renderThemeSelection function
const renderThemeSelectionCode = `
  const renderThemeSelection = () => (
    <div className="flex flex-col gap-6 relative z-10 h-[calc(100vh-200px)] w-full">
      <div className="space-y-4 p-5 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm flex-1">
        <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-300 border-b border-white/5 pb-3">Visual Style (HTML5 Canvas)</h3>
        <p className="text-xs text-zinc-400 leading-relaxed font-mono">
          Select the HTML5 canvas layout style. More styles will be added in future updates.
        </p>
        
        <div className="grid grid-cols-2 gap-4 mt-4">
           {['default', 'minimal', 'bold', 'overlay'].map((style) => (
             <button
                key={style}
                onClick={() => setCanvasStyle(style)}
                className={\`relative p-4 rounded-xl border flex flex-col items-center gap-3 transition-all duration-300 \${canvasStyle === style ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300 shadow-[0_0_20px_rgba(99,102,241,0.15)] ring-1 ring-indigo-500/50' : 'bg-black/40 border-white/5 text-zinc-400 hover:bg-white/5'}\`}
             >
                <div className="w-12 h-12 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
                   <Sparkles className={\`w-6 h-6 \${canvasStyle === style ? 'text-indigo-400' : 'text-zinc-500'}\`} />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider capitalize">{style}</span>
                {style === 'default' && (
                   <span className="absolute top-2 right-2 flex w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                )}
             </button>
           ))}
        </div>
      </div>
    </div>
  );
`;

const getTabNameIndex = code.indexOf(`  const getTabName = (tab: string) =>`);
code = code.substring(0, getTabNameIndex) + renderThemeSelectionCode + "\n" + code.substring(getTabNameIndex);

// replace render mechanism for left panel and bottom drawer
const newRenderMechanismStr = `
        {/* Desktop Controls (Left Panel) */}
        <div className="hidden lg:flex flex-col w-[600px] xl:w-[650px] shrink-0 bg-[#120F1D] rounded-2xl border border-white/5 shadow-2xl relative overflow-hidden">
           {/* Desktop Tabs / Settings Scroll Area */}
           <div className="flex-1 overflow-y-auto custom-scrollbar p-6 flex flex-col h-full">
             {!aiImageBase64 ? (
                 <div className="flex flex-col h-[calc(100vh-150px)]">
                    <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/5 shrink-0">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-sm font-bold uppercase tracking-widest text-indigo-300">
                                {setupStep === 1 && 'Step 1: Media Setup'}
                                {setupStep === 2 && 'Step 2: Choose Style'}
                                {setupStep === 3 && 'Step 3: Format Layout'}
                            </h2>
                            <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider">Setup generation parameters</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                            {[1,2,3].map(s => (
                                <div key={s} className={\`w-2 h-2 rounded-full transition-all duration-300 \${setupStep === s ? 'w-6 bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]' : setupStep > s ? 'bg-indigo-500/40' : 'bg-white/10'}\`} />
                            ))}
                        </div>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto pr-2 pb-4">
                        {setupStep === 1 && renderSourceSettings()}
                        {setupStep === 2 && renderThemeSelection()}
                        {setupStep === 3 && renderPromptSettings()}
                    </div>

                    <div className="pt-5 border-t border-white/5 flex items-center justify-between mt-auto shrink-0 bg-[#120F1D]/80 backdrop-blur-md">
                        {setupStep > 1 ? (
                            <button onClick={() => setSetupStep(prev => prev - 1)} className="px-5 py-2.5 rounded-xl border border-white/10 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-white hover:bg-white/5 transition-all">
                                Back
                            </button>
                        ) : <div />}

                        {setupStep < 3 ? (
                            <button 
                                onClick={() => setSetupStep(prev => prev + 1)} 
                                disabled={setupStep === 1 && sourceFiles.length === 0}
                                className="px-6 py-2.5 rounded-xl bg-white text-black font-bold text-xs uppercase tracking-wider hover:bg-zinc-200 transition-all disabled:opacity-50 flex items-center gap-2"
                            >
                                Next <ArrowRightCircle className="w-4 h-4" />
                            </button>
                        ) : (
                            <button
                                onClick={handleGenerate}
                                disabled={isGenerating || sourceFiles.length === 0 || isExtractingFrames}
                                className="bg-indigo-600 hover:bg-indigo-500 text-white disabled:bg-white/5 disabled:text-zinc-500 disabled:border overflow-hidden disabled:border-white/10 disabled:cursor-not-allowed rounded-xl py-2.5 px-6 text-xs font-bold transition-all active:scale-[0.98] flex items-center gap-2 shadow-[0_0_20px_rgba(99,102,241,0.4)] disabled:shadow-none"
                            >
                                {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                                <span>Generate Layout</span>
                            </button>
                        )}
                    </div>
                 </div>
             ) : (
                 <div className="flex flex-col h-[calc(100vh-150px)]">
                     <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/5 shrink-0">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-sm font-bold uppercase tracking-widest text-emerald-400">Layout Generated</h2>
                            <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider">Tweak appearance texts and style</p>
                        </div>
                        <button onClick={() => { setAiImageBase64(null); setSetupStep(1); }} className="px-3 py-1.5 rounded-xl border border-white/10 text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:text-white hover:bg-white/5 transition-all">
                            Start Over
                        </button>
                    </div>
                    <div className="flex items-center gap-2 mb-6 p-1 bg-black/40 rounded-xl border border-white/5 shrink-0">
                        <button onClick={() => setActiveTab('text')} className={\`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all \${activeTab === 'text' ? 'bg-indigo-500/20 text-indigo-300' : 'text-zinc-500 hover:text-zinc-300'}\`}>Texts</button>
                        <button onClick={() => setActiveTab('style')} className={\`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all \${activeTab === 'style' ? 'bg-indigo-500/20 text-indigo-300' : 'text-zinc-500 hover:text-zinc-300'}\`}>Decor</button>
                    </div>
                    <div className="flex-1 overflow-y-auto pr-2 pb-4">
                        {activeTab === 'text' ? renderTextSettings() : renderStyleSettings()}
                    </div>
                 </div>
             )}
           </div>
        </div>

        {/* Mobile/Shared Preview Area */}`;

const desktopStartIndex = code.indexOf(`{/* Desktop Controls (Left Panel) */}`);
const desktopEndIndex = code.indexOf(`{/* Mobile/Shared Preview Area */}`);

code = code.substring(0, desktopStartIndex) + newRenderMechanismStr + code.substring(desktopEndIndex + 34);

// For mobile layout:
// Remove bottom drawer for pre-generation, replace it.

const mobileBottomStr = `
        {/* Mobile Layout Controls */}
        <div className="lg:hidden absolute bottom-0 left-0 right-0 bg-[#09090b] backdrop-blur-2xl border-t border-white/10 transition-all duration-300 flex flex-col z-30 shadow-[0_-10px_30px_rgba(0,0,0,0.8)] pb-safe">
           {!aiImageBase64 ? (
               <div className="flex flex-col h-[60vh] min-h-[400px]">
                   <div className="h-12 flex items-center justify-between px-4 border-b border-white/5 shrink-0 bg-white/[0.02]">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 flex items-center gap-2">
                           <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                           Step {setupStep} of 3
                        </span>
                        <div className="flex items-center gap-1">
                            {[1,2,3].map(s => (
                                <div key={s} className={\`w-1.5 h-1.5 rounded-full transition-all duration-300 \${setupStep === s ? 'w-4 bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]' : setupStep > s ? 'bg-indigo-500/40' : 'bg-white/10'}\`} />
                            ))}
                        </div>
                   </div>
                   <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-gradient-to-b from-transparent to-black/40">
                        {setupStep === 1 && renderSourceSettings()}
                        {setupStep === 2 && renderThemeSelection()}
                        {setupStep === 3 && renderPromptSettings()}
                   </div>
                   <div className="h-16 border-t border-white/5 flex items-center justify-between px-4 shrink-0 bg-[#09090b]">
                        {setupStep > 1 ? (
                            <button onClick={() => setSetupStep(prev => prev - 1)} className="px-4 py-2 rounded-lg border border-white/10 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-white transition-all">Back</button>
                        ) : <div />}

                        {setupStep < 3 ? (
                            <button 
                                onClick={() => setSetupStep(prev => prev + 1)} 
                                disabled={setupStep === 1 && sourceFiles.length === 0}
                                className="px-5 py-2 rounded-lg bg-white text-black font-bold text-xs uppercase tracking-wider disabled:opacity-50 flex items-center gap-2 disabled:bg-white/5 disabled:text-zinc-500"
                            >
                                Next <ArrowRightCircle className="w-4 h-4 text-inherit" />
                            </button>
                        ) : (
                            <button
                                onClick={handleGenerate}
                                disabled={isGenerating || sourceFiles.length === 0 || isExtractingFrames}
                                className="bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 disabled:cursor-not-allowed rounded-lg py-2 px-5 text-xs font-bold transition-all flex items-center gap-2 shadow-[0_0_15px_rgba(99,102,241,0.4)]"
                            >
                                {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                                <span>Generate</span>
                            </button>
                        )}
                   </div>
               </div>
           ) : (
               <>
                   {/* Mobile Post-Generation Drawer & Tools */}
                   <div className={\`transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] \${activeTab ? 'h-[40vh] min-h-[300px] border-b border-white/5' : 'h-0 opacity-0 overflow-hidden'} flex flex-col shrink-0\`}>
                      {activeTab && (
                          <>
                              <div className="h-12 flex items-center justify-between px-4 border-b border-white/5 shrink-0 bg-white/[0.02]">
                                <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                                  {getTabName(activeTab)} Settings
                                </span>
                                <button onClick={() => setActiveTab(null as any)} className="p-1.5 bg-white/5 text-zinc-400 hover:text-white rounded-full transition-colors active:scale-95">
                                  <ChevronDown className="w-5 h-5" />
                                </button>
                              </div>
                              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-gradient-to-b from-transparent to-black/40">
                                  {activeTab === 'text' && renderTextSettings()}
                                  {activeTab === 'style' && renderStyleSettings()}
                              </div>
                          </>
                      )}
                   </div>
                   <div className="h-[84px] shrink-0 flex items-center justify-center px-4 overflow-x-auto gap-8 z-40 relative px-6 w-full justify-between max-w-[400px] mx-auto">
                        <button onClick={() => { setAiImageBase64(null); setSetupStep(1); }} className="flex flex-col items-center justify-center gap-1.5 text-rose-400 hover:text-rose-300 shrink-0">
                           <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-rose-500/10 border border-rose-500/20"><Trash2 className="w-5 h-5" /></div>
                           <span className="text-[10px] font-semibold uppercase tracking-wider">Reset</span>
                        </button>
                        <ToolButton icon={Type} label="Texts" active={activeTab === 'text'} onClick={() => setActiveTab(activeTab === 'text' ? null as any : 'text')} />
                        <ToolButton icon={Sparkles} label="Decor" active={activeTab === 'style'} onClick={() => setActiveTab(activeTab === 'style' ? null as any : 'style')} />
                   </div>
               </>
           )}
        </div>
      </div>`;


const mobileLayoutStartIndex = code.indexOf(`{/* Mobile: Bottom Settings Drawer */}`);
const mobileLayoutEndIndex = code.indexOf(`{/* Generating Full Screen Overlay */}`);

code = code.substring(0, mobileLayoutStartIndex) + mobileBottomStr + code.substring(mobileLayoutEndIndex);

// Also remove the "Generate" / "Export" button from top header on mobile or change state dependency.
const topHeaderStr = `        <div className="flex items-center gap-2">
          {aiImageBase64 && (
             <button
                 onClick={() => { setAiImageBase64(null); setSetupStep(1); }}
                 className="hidden lg:flex bg-white/5 hover:bg-white/10 text-zinc-400 rounded-lg py-1.5 px-3 text-xs font-bold transition-all border border-white/10 uppercase tracking-wider"
             >
                 Restart
             </button>
          )}
          
          <button
              onClick={handleDownload}
              disabled={!aiImageBase64}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-white/10 disabled:text-zinc-600 disabled:opacity-50 text-white rounded-lg p-1.5 lg:py-1.5 lg:px-4 transition-all flex items-center gap-2 shadow-[0_0_15px_rgba(99,102,241,0.3)] disabled:shadow-none"
              title="Export"
          >
              <Download className="w-4 h-4" />
              <span className="hidden lg:inline text-xs font-bold uppercase tracking-wider">Export</span>
          </button>
        </div>`;

const headerSearchStart = code.indexOf(`<div className="flex items-center gap-2">\n          <button\n              onClick={handleGenerate}`);
const headerSearchEnd = code.indexOf(`</header>`);

if(headerSearchStart !== -1) {
    code = code.substring(0, headerSearchStart) + topHeaderStr + "\n      " + code.substring(headerSearchEnd);
}

fs.writeFileSync('src/App.tsx', code);
console.log('updated src/App.tsx');
