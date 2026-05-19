const fs = require('fs');

const code = fs.readFileSync('src/App.tsx', 'utf-8');

// Find the return statement
const returnIndex = code.indexOf('  return (\n');
if (returnIndex === -1) throw new Error('Return not found');

const beforeReturn = code.substring(0, returnIndex);

// Let's create reusable settings pieces
const newRender = `
  const getTabName = (tab: string) => {
    switch (tab) {
      case 'source': return 'Images';
      case 'prompt': return 'Format';
      case 'text': return 'Texts';
      case 'style': return 'Decor';
      default: return '';
    }
  };

  const ToolButton = ({ icon: Icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) => (
    <button onClick={onClick} className={\`flex flex-col items-center justify-center gap-1.5 focus:outline-none shrink-0 min-w-[72px] transition-all \${active ? 'text-indigo-400' : 'text-zinc-400 hover:text-zinc-200'}\`}>
       <div className={\`w-12 h-12 flex items-center justify-center rounded-xl transition-all \${active ? 'bg-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.2)]' : 'bg-white/5 border border-white/5 hover:bg-white/10'}\`}>
          <Icon className="w-5 h-5" />
       </div>
       <span className="text-[10px] font-semibold uppercase tracking-wider">{label}</span>
    </button>
  );

  const renderSourceSettings = () => (
    <div className="flex flex-col gap-6 relative z-10">
      <div className="space-y-3 p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm">
        <label className="text-xs font-mono uppercase tracking-widest text-zinc-400">0. API Key (Optional)</label>
        <div className="relative flex items-center gap-2">
          <input
            type="password"
            value={apiKey}
            onChange={(e) => {
              setApiKey(e.target.value);
              setKeyStatus('idle');
            }}
            placeholder="Leave blank to use default"
            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all font-mono text-white placeholder-zinc-500 shadow-inner"
          />
          <button
            type="button"
            onClick={handleKeyCheck}
            disabled={!apiKey.trim() || keyStatus === 'checking'}
            className="px-4 py-3 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 text-xs rounded-xl font-medium transition-colors disabled:opacity-50 flex items-center gap-2 min-w-[90px] justify-center shrink-0"
          >
            {keyStatus === 'checking' && <Loader2 className="w-4 h-4 animate-spin" />}
            {keyStatus === 'idle' && 'Check Key'}
            {keyStatus === 'valid' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
            {keyStatus === 'invalid' && <XCircle className="w-4 h-4 text-rose-400" />}
          </button>
        </div>
      </div>

      <div className="space-y-3 p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm">
        <div className="flex items-center justify-between border-b border-white/5 pb-2">
            <label className="text-xs font-mono uppercase tracking-widest text-zinc-400">1. Source Images</label>
            <span className="text-xs text-zinc-500 px-2 py-1 bg-black/40 rounded-md border border-white/5 font-mono">{sourceFiles.length} / 5</span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-3 pt-2">
          {sourceFiles.map((file, idx) => (
            <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-white/10 group shadow-md shadow-black/50 bg-black/40">
                <img src={URL.createObjectURL(file)} alt="" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button 
                    onClick={() => removeFile(idx)}
                    className="p-2 bg-rose-500/90 backdrop-blur-md rounded-full shadow-lg hover:scale-110 transition-transform"
                  >
                    <Trash2 className="w-4 h-4 text-white" />
                  </button>
                </div>
            </div>
          ))}
          {sourceFiles.length < 5 && (
              <label className="aspect-square rounded-xl border-2 border-dashed border-white/10 hover:border-indigo-500/50 bg-white/[0.02] hover:bg-indigo-500/10 flex flex-col items-center justify-center cursor-pointer transition-all text-zinc-500 hover:text-indigo-400 group">
                <Upload className="w-6 h-6 mb-2 opacity-50 group-hover:opacity-100 group-hover:-translate-y-1 transition-all" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Add Image</span>
                <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleFileSelect(e.target.files)} ref={fileInputRef}/>
              </label>
          )}
        </div>
      </div>
    </div>
  );

  const renderPromptSettings = () => (
    <div className="flex flex-col gap-6 relative z-10 w-full h-full pb-4">
      <div className="space-y-3 shrink-0 p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm">
        <label className="text-xs font-mono uppercase tracking-widest text-zinc-400">Aspect Ratio</label>
        <div className="grid grid-cols-3 gap-2">
          {(['9:16', '3:4', '16:9'] as const).map(ratio => (
            <button
              key={ratio}
              onClick={() => setOutputAspectRatio(ratio)}
              className={\`py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 \${outputAspectRatio === ratio ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shadow-[0_0_15px_rgba(99,102,241,0.2)] scale-[1.02]' : 'bg-black/40 border border-white/5 text-zinc-400 hover:bg-white/10 hover:text-zinc-200 shadow-inner'}\`}
            >
              {ratio}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3 flex-[1_1_0] flex flex-col min-h-[160px] p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm">
        <div className="flex justify-between items-center sm:flex-row flex-col sm:gap-0 gap-3 border-b border-white/5 pb-3">
          <label className="text-xs font-mono uppercase tracking-widest text-zinc-400">AI Instructions</label>
          <select 
            className="w-full sm:w-auto bg-indigo-500/10 backdrop-blur-md border border-indigo-500/30 text-xs rounded-xl px-3 py-2 text-indigo-300 outline-none focus:ring-2 focus:ring-indigo-500 max-w-[250px] truncate cursor-pointer uppercase tracking-wider font-semibold"
            onChange={(e) => {
              const preset = PROMPT_PRESETS.find(p => p.name === e.target.value);
              if (preset) setPrompt(preset.prompt);
            }}
          >
            <option value="">-- Replace with Preset --</option>
            {PROMPT_PRESETS.map(p => (
              <option key={p.name} value={p.name}>{p.name}</option>
            ))}
          </select>
        </div>
        <textarea 
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="w-full h-full min-h-[120px] bg-black/40 border border-white/5 rounded-xl p-4 text-xs font-mono text-zinc-300 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 resize-none shadow-inner leading-relaxed custom-scrollbar"
          placeholder="Describe how AI should arrange the images..."
        />
      </div>
    </div>
  );

  const renderTextSettings = () => (
    <div className="flex flex-col gap-6 relative z-10 w-full">
      <div className="flex justify-between items-center bg-gradient-to-r from-indigo-500/10 to-transparent border border-indigo-500/20 p-4 rounded-2xl backdrop-blur-sm shadow-sm">
        <span className="text-xs font-semibold uppercase tracking-widest text-indigo-300 flex items-center gap-2">
          <Type className="w-4 h-4" />
          Typography Mode
        </span>
        <label className="flex items-center gap-2 cursor-pointer bg-black/40 px-3 py-2 rounded-xl border border-white/5 hover:bg-black/60 transition-colors">
          <input 
            type="checkbox" 
            checked={isSingleLineTitle}
            onChange={(e) => setIsSingleLineTitle(e.target.checked)}
            className="w-4 h-4 rounded bg-white/5 border-white/10 text-indigo-500 focus:ring-indigo-500 focus:ring-offset-transparent shadow-inner" 
          />
          <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-200">Single Line Config</span>
        </label>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-3 p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm">
          <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <label className="text-xs font-mono uppercase tracking-widest text-zinc-400">{isSingleLineTitle ? 'Heading (Left)' : 'Top Heading'}</label>
              <div className="p-1 rounded-lg border border-white/10 bg-black/40 shadow-inner flex items-center justify-center">
                <input type="color" value={text1Color} onChange={(e) => setText1Color(e.target.value)} className="w-6 h-6 rounded-md cursor-pointer bg-transparent border-0 p-0" />
              </div>
          </div>
          <input 
              type="text" 
              value={text1}
              onChange={(e) => setText1(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all font-sans shadow-inner placeholder-zinc-600 mt-2"
              placeholder="Enter top text..."
          />
        </div>
        
        <div className="space-y-3 p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm">
          <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <label className="text-xs font-mono uppercase tracking-widest text-zinc-400">{isSingleLineTitle ? 'Heading (Right)' : 'Bottom Heading'}</label>
              <div className="p-1 rounded-lg border border-white/10 bg-black/40 shadow-inner flex items-center justify-center">
                <input type="color" value={text2Color} onChange={(e) => setText2Color(e.target.value)} className="w-6 h-6 rounded-md cursor-pointer bg-transparent border-0 p-0" />
              </div>
          </div>
          <input 
              type="text" 
              value={text2}
              onChange={(e) => setText2(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all font-sans shadow-inner placeholder-zinc-600 mt-2"
              placeholder="Enter bottom text..."
          />
        </div>
      </div>

      <div className="space-y-4 p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm">
        <div className="space-y-2">
          <div className="flex justify-between items-center pb-2">
            <label className="text-xs font-mono uppercase tracking-widest text-zinc-400">Custom Font Load</label>
            <button 
              onClick={() => setFontFamily('"Pyidaungsu", "Myanmar Text", sans-serif')}
              className="text-[10px] uppercase font-semibold tracking-wider text-indigo-400 hover:text-indigo-300 px-3 py-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 transition-colors"
            >
              Default Font
            </button>
          </div>
          
          <div className="flex gap-2">
            <input 
                type="text" 
                value={customFontUrl}
                onChange={(e) => setCustomFontUrl(e.target.value)}
                placeholder='URL (https://fonts.googleapis.com/...)'
                className="flex-1 min-w-0 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all font-mono shadow-inner placeholder-zinc-600"
            />
            <label className="flex items-center justify-center bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 rounded-xl px-4 cursor-pointer transition-colors shadow-sm shrink-0">
                <Upload className="w-4 h-4 mr-2" />
                <span className="text-[10px] font-semibold uppercase tracking-wider">File</span>
                <input 
                  type="file" 
                  accept=".ttf,.otf,.woff,.woff2" 
                  className="hidden" 
                  onChange={handleFontUpload}
                  ref={fontInputRef}
                />
            </label>
          </div>
          {localFontFile && (
              <div className="mt-2 p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs text-emerald-300 font-mono truncate">{localFontFile.name} loaded successfully</span>
                <span className="text-[10px] text-zinc-500 ml-auto whitespace-nowrap hidden sm:inline">Active in preview</span>
              </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderStyleSettings = () => (
    <div className="flex flex-col gap-6 relative z-10 pb-4 w-full">
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-4 p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">Border Width</label>
              <span className="text-[10px] text-zinc-300 font-mono bg-black/40 px-2 py-1 rounded-md border border-white/10 shadow-inner">{borderWidth}px</span>
            </div>
            <input type="range" min="0" max="100" value={borderWidth} onChange={e => setBorderWidth(Number(e.target.value))} className="w-full h-2 rounded-lg appearance-none bg-white/10 accent-indigo-500 cursor-ew-resize align-middle mt-2"/>
          </div>
          
          <div className="space-y-3 mt-4 pt-4 border-t border-white/5">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">Border/Frame Color</label>
              <div className="p-1 rounded-lg border border-white/10 bg-black/40 shadow-inner">
                  <input type="color" value={frameColor} onChange={e => setFrameColor(e.target.value)} className="w-8 h-8 rounded-md cursor-pointer bg-transparent border-0 p-0 block" />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">Header Size</label>
              <span className="text-[10px] text-zinc-300 font-mono bg-black/40 px-2 py-1 rounded-md border border-white/10 shadow-inner">{headerHeight}px</span>
            </div>
            <input type="range" min="150" max="600" value={headerHeight} onChange={e => setHeaderHeight(Number(e.target.value))} className="w-full h-2 rounded-lg appearance-none bg-white/10 accent-indigo-500 cursor-ew-resize align-middle mt-2"/>
          </div>

          <div className="space-y-3 mt-4 pt-4 border-t border-white/5">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">Text Font Size</label>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={autoFontSize}
                    onChange={(e) => setAutoFontSize(e.target.checked)}
                    className="w-3.5 h-3.5 rounded bg-black/40 border-white/10 text-indigo-500 focus:ring-indigo-500/50" 
                  />
                  <span className="text-[10px] uppercase font-bold text-zinc-500">Auto</span>
                </label>
                {!autoFontSize && <span className="text-[10px] text-zinc-300 font-mono bg-black/40 px-2 py-1 rounded-md border border-white/10 shadow-inner">{fontSize}px</span>}
              </div>
            </div>
            {!autoFontSize && (
              <input type="range" min="30" max="200" value={fontSize} onChange={e => setFontSize(Number(e.target.value))} className="w-full h-2 rounded-lg appearance-none bg-white/10 accent-indigo-500 cursor-ew-resize align-middle mt-2"/>
            )}
          </div>
        </div>
      </div>

      <div className="p-5 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 space-y-6 backdrop-blur-sm shadow-sm">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-indigo-300 border-b border-white/5 pb-2">Status Bar Theme</h3>
        <div className="grid sm:grid-cols-2 gap-6">
          <div className="space-y-3">
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 flex items-center justify-between">Left Gradient Tint</label>
              <div className="flex items-center gap-3 p-2 bg-black/40 rounded-xl border border-white/5 shadow-inner">
                <input type="color" value={progressLeftColor} onChange={e => setProgressLeftColor(e.target.value)} className="w-10 h-10 rounded-lg cursor-pointer bg-transparent border-0 p-0 block shrink-0" />
                <div className="flex-1 text-[10px] text-zinc-300 font-mono bg-white/5 px-3 py-2 rounded-lg border border-white/5 flex items-center justify-center uppercase">{progressLeftColor}</div>
              </div>
          </div>
          <div className="space-y-3">
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 flex items-center justify-between">Right Gradient Tint</label>
              <div className="flex items-center gap-3 p-2 bg-black/40 rounded-xl border border-white/5 shadow-inner">
                <input type="color" value={progressRightColor} onChange={e => setProgressRightColor(e.target.value)} className="w-10 h-10 rounded-lg cursor-pointer bg-transparent border-0 p-0 block shrink-0" />
                <div className="flex-1 text-[10px] text-zinc-300 font-mono bg-white/5 px-3 py-2 rounded-lg border border-white/5 flex items-center justify-center uppercase">{progressRightColor}</div>
              </div>
          </div>
        </div>
        <div className="space-y-3 pt-4 border-t border-white/5">
          <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">Completion Position</label>
              <span className="text-[10px] text-indigo-300 font-mono bg-indigo-500/10 border border-indigo-500/20 px-2 py-1 rounded-md shadow-inner">{progressBarProgress}%</span>
          </div>
          <input type="range" min="0" max="100" value={progressBarProgress} onChange={e => setProgressBarProgress(Number(e.target.value))} className="w-full h-2 rounded-lg appearance-none bg-white/10 accent-indigo-500 cursor-ew-resize align-middle mt-2"/>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-[100dvh] w-full bg-[#0B0914] text-zinc-100 flex flex-col overflow-hidden font-sans selection:bg-indigo-500/30 relative">
      {/* Top Header */}
      <header className="h-14 shrink-0 flex items-center justify-between px-4 lg:px-6 bg-[#0B0914] border-b border-white/5 z-40 relative shadow-sm">
        <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400 drop-shadow-[0_0_8px_rgba(129,140,248,0.5)]" />
            <span className="font-bold tracking-widest uppercase text-white">Team Alpha AI</span>
        </div>
        <div className="flex items-center gap-2">
          <button
              onClick={handleGenerate}
              disabled={isGenerating || sourceFiles.length === 0}
              className="bg-indigo-600 hover:bg-indigo-500 text-white disabled:bg-white/5 disabled:text-zinc-500 disabled:border overflow-hidden disabled:border-white/10 disabled:cursor-not-allowed rounded-lg py-1.5 px-4 text-xs font-bold transition-all active:scale-[0.98] flex items-center gap-2 shadow-[0_0_15px_rgba(99,102,241,0.3)] disabled:shadow-none"
          >
              {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>Generate</span>
          </button>
          <button
              onClick={handleDownload}
              className="bg-white/10 hover:bg-white/20 text-white rounded-lg p-1.5 transition-all"
              title="Export"
          >
              <Download className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 relative flex flex-col lg:flex-row overflow-hidden lg:p-6 lg:gap-6 w-full">
        
        {/* Desktop Controls (Left Panel) */}
        <div className="hidden lg:flex flex-col w-[600px] xl:w-[650px] shrink-0 bg-[#120F1D] rounded-2xl border border-white/5 shadow-2xl relative overflow-hidden">
           {/* Desktop Tabs / Settings Scroll Area */}
           <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-12">
             <section>
               <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400 mb-4 border-b border-white/5 pb-2">Images</h2>
               {renderSourceSettings()}
             </section>
             <section>
               <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400 mb-4 border-b border-white/5 pb-2">Format</h2>
               {renderPromptSettings()}
             </section>
             <section>
               <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400 mb-4 border-b border-white/5 pb-2">Texts</h2>
               {renderTextSettings()}
             </section>
             <section>
               <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400 mb-4 border-b border-white/5 pb-2">Decor</h2>
               {renderStyleSettings()}
             </section>
           </div>
        </div>

        {/* Mobile/Shared Preview Area */}
        <div className="flex-[1_1_0] relative flex flex-col items-center justify-center min-h-0 bg-[#120F1D] lg:border border-white/5 lg:rounded-2xl z-0 p-4 md:p-8 overflow-hidden w-full order-first lg:order-last">
          {/* Desktop Preview Header */}
          <div className="absolute top-6 left-6 hidden lg:block text-xs font-bold tracking-widest text-zinc-500 uppercase">Preview</div>
          
          {/* Background Decor */}
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNykiLz48L3N2Zz4=')] [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_80%)] opacity-70 pointer-events-none lg:opacity-30 lg:rounded-2xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 max-h-[80vh] aspect-[3/4] bg-indigo-500/10 blur-[100px] rounded-full pointer-events-none" />
          
          {error && (
            <div className="relative z-20 mb-4 p-2.5 px-4 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-400 text-xs font-mono backdrop-blur-sm max-w-md text-center shadow-lg w-full flex items-center justify-center gap-2">
              <XCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">{error}</span>
            </div>
          )}

          {/* Actual Canvas Preview Area */}
          <div 
            className="relative z-10 max-w-full max-h-[100%] rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] ring-1 ring-white/10 bg-[#09090b] flex items-center justify-center transition-all duration-500 ease-out group"
            style={{ aspectRatio: outputAspectRatio.replace(':', '/'), height: error ? 'min(calc(100% - 60px), 80vh)' : '100%', maxHeight: '600px', flexShrink: 1, minHeight: 0 }}
          >
              <div className="absolute inset-0 bg-gradient-to-t from-indigo-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none z-10" />
              <canvas
                ref={canvasRef}
                className="w-full h-full object-contain relative z-0 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                style={{ objectFit: 'contain' }}
              />
          </div>
        </div>

        {/* Mobile: Bottom Settings Drawer */}
        <div className={\`lg:hidden absolute bottom-[84px] left-0 right-0 bg-[#09090b] backdrop-blur-2xl border-t border-white/10 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] \${activeTab ? 'h-[45vh] md:h-[40vh] min-h-[300px] shadow-[0_-10px_30px_rgba(0,0,0,0.3)]/50' : 'h-0 border-transparent shadow-none'} flex flex-col z-30 overflow-hidden shrink-0\`}>
          {activeTab && (
            <>
              {/* Drawer Header (Collapse handle) */}
              <div className="h-12 flex items-center justify-between px-4 border-b border-white/5 shrink-0 bg-white/[0.02]">
                <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                  {getTabName(activeTab)} Settings
                </span>
                <button onClick={() => setActiveTab(null)} className="p-1.5 bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white rounded-full transition-colors active:scale-95">
                  <ChevronDown className="w-5 h-5" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-gradient-to-b from-transparent to-black/40">
                  {activeTab === 'source' && renderSourceSettings()}
                  {activeTab === 'prompt' && renderPromptSettings()}
                  {activeTab === 'text' && renderTextSettings()}
                  {activeTab === 'style' && renderStyleSettings()}
              </div>
            </>
          )}
        </div>

        {/* Mobile: Bottom Main Tool Bar */}
        <div className="lg:hidden absolute bottom-0 left-0 right-0 h-[84px] shrink-0 bg-[#09090b] border-t border-white/10 flex items-center justify-center px-4 overflow-x-auto gap-4 sm:gap-8 z-40 pb-safe shadow-[0_-10px_30px_rgba(0,0,0,0.8)]">
            <ToolButton icon={ImageIcon} label="Images" active={activeTab === 'source'} onClick={() => setActiveTab(activeTab === 'source' ? null : 'source')} />
            <ToolButton icon={Sparkles} label="Format" active={activeTab === 'prompt'} onClick={() => setActiveTab(activeTab === 'prompt' ? null : 'prompt')} />
            <ToolButton icon={Type} label="Texts" active={activeTab === 'text'} onClick={() => setActiveTab(activeTab === 'text' ? null : 'text')} />
            <div className="w-px h-8 bg-white/10 mx-2 hidden sm:block" />
            <ToolButton icon={Sparkles} label="Decor" active={activeTab === 'style'} onClick={() => setActiveTab(activeTab === 'style' ? null : 'style')} />
        </div>
      </div>

      {/* Generating Full Screen Overlay */}
      {isGenerating && (
          <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center pointer-events-auto">
            <div className="flex flex-col items-center gap-5 text-center p-8 bg-[#0B0914] border border-white/10 rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.8)] mx-4">
                <div className="relative">
                  <div className="w-16 h-16 border-4 border-white/10 border-t-indigo-500 rounded-full animate-spin"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                      <Sparkles className="w-6 h-6 text-indigo-400 animate-pulse" />
                  </div>
                </div>
                <div>
                  <p className="font-bold text-lg text-white mb-2 tracking-tight">Synthesizing Design...</p>
                  <p className="text-xs text-zinc-400 font-mono max-w-[280px] leading-relaxed">Applying AI emotional models and composite layout structure natively. Please hold on.</p>
                </div>
            </div>
          </div>
      )}
    </div>
  );
}
\`;

fs.writeFileSync('src/App.tsx.new', beforeReturn + newRender);
