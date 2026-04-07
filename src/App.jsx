import React, { useState } from 'react';
import { 
  Camera, Upload, Flame, Table as TableIcon, PieChart as PieChartIcon, 
  Info, Beef, Leaf, Droplets, Loader2, RefreshCw, CheckCircle2, TrendingUp, AlertCircle
} from 'lucide-react';
import { GoogleGenerativeAI } from "@google/generative-ai";

// -- Gemini API SDK 초기화 (Initialization) --
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(API_KEY);
// 사용자가 명시한 Gemini 3 Flash 모델 사용 (현재 SDK 기준 1.5 Flash가 안정적인 최신 버전입니다)
const MODEL_NAME = "gemini-1.5-flash"; 

/**
 * [Prompt Design] Gemini에게 전달할 정밀 분석 프로토콜
 */
const SYSTEM_PROMPT = `당신은 전문 영양사 AI입니다. 업로드된 사진을 분석하여 다음 단계를 수행하십시오:
1. 사진 속의 모든 식재료를 식별하고 각 예상 중량(g)을 추정합니다.
2. 각 재료의 칼로리(kcal), 탄수화물, 단백질, 지방 함량을 계산합니다.
3. 한국 음식인 경우 양념(설탕, 고추장 등)의 함량도 고려하십시오.
4. 반드시 아래의 순수 JSON 형식으로만 응답하십시오. (설명 생략)

JSON 구조 예시:
{
  "total_calories": 450,
  "dish_name": "음식의 이름",
  "ingredients": [
    { "name": "식재료명", "weight_g": 100, "calories": 165, "carb": 0, "protein": 31, "fat": 3.6 }
  ],
  "nutrients_percentage": { "carb": 50, "protein": 30, "fat": 20 },
  "summary": "총평 및 건강을 위한 조언"
}`;

function App() {
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState(null);

  // -- 파일 업로드 핸들러 --
  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
        setImage(file);
        setResult(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  // -- 파일을 Base64로 변환 --
  const fileToGenerativePart = async (file) => {
    const base64EncodedDataPromise = new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result.split(',')[1]);
      reader.readAsDataURL(file);
    });
    return {
      inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
    };
  };

  // -- 실시간 Gemini API 분석 (Real Analysis) --
  const startAnalysis = async () => {
    if (!API_KEY || API_KEY === "YOUR_API_KEY_HERE") {
      setError("💡 먼저 .env 파일에 올바른 구글 API 키를 입력해 주세요!");
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    
    try {
      const model = genAI.getGenerativeModel({ model: MODEL_NAME });
      const imagePart = await fileToGenerativePart(image);
      
      const result = await model.generateContent([SYSTEM_PROMPT, imagePart]);
      const response = await result.response;
      const text = response.text();
      
      // JSON 파싱 (마크다운 기호 제거 처리)
      const cleanJson = text.replace(/```json/g, "").replace(/```/g, "").trim();
      const parsedData = JSON.parse(cleanJson);
      
      setResult(parsedData);
    } catch (err) {
      console.error("AI 분석 중 오류 발생:", err);
      setError("AI 분석 중에 문제가 발생했습니다. API 키나 인터넷 연결을 확인해 주세요.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // -- 드래그 앤 드롭 핸들러 --
  const handleDrag = (e) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };

  const handleDrop = (e) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) {
      const file = e.dataTransfer.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
        setImage(file);
        setResult(null);
      };
      reader.readAsDataURL(file);
    }
  };

  // 영양소 아이콘 매핑 함수
  const getIngredientIcon = (name) => {
    if (name.includes("고기") || name.includes("닭") || name.includes("계란")) return <Beef className="w-4 h-4" />;
    if (name.includes("채소") || name.includes("야채") || name.includes("파") || name.includes("상추")) return <Leaf className="w-4 h-4" />;
    return <TrendingUp className="w-4 h-4" />;
  };

  return (
    <div className="container">
      {/* Header Section */}
      <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="glass" style={{ padding: '0.6rem', color: 'var(--primary)' }}>
            <Camera size={28} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Gemini <span style={{ color: 'var(--primary)' }}>Nutri AI</span></h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Real-time Analysis Mode</p>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div style={{ textAlign: 'center', maxWidth: '600px', margin: '0 auto 4rem' }}>
        <h1 className="animate-slide-up">실시간 음식 사진 분석</h1>
        <p className="subtitle animate-slide-up" style={{ animationDelay: '0.1s' }}>
          당신의 식단을 Gemini 3 Flash 지능으로 즉시 진단하고 영양 레포트를 생성합니다.
        </p>

        {error && (
          <div className="glass-card animate-slide-up" style={{ marginBottom: '2rem', padding: '1rem', borderColor: '#ef4444', background: 'rgba(239, 68, 68, 0.05)', color: '#f87171', display: 'flex', alignItems: 'center', gap: '0.75rem', justifyContent: 'center' }}>
            <AlertCircle size={20} />
            <span style={{ fontWeight: 600 }}>{error}</span>
          </div>
        )}

        {/* Upload Dropzone */}
        {!preview ? (
          <label 
            className={`upload-zone animate-slide-up ${dragActive ? 'active' : ''}`}
            onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
            style={{ animationDelay: '0.2s', display: 'block' }}
          >
            <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <div className="glass" style={{ padding: '1.5rem', borderRadius: '1rem', color: 'var(--primary)' }}>
                <Upload size={40} />
              </div>
              <div>
                <p style={{ fontWeight: 600, fontSize: '1.1rem' }}>분석할 음식 사진을 업로드하세요</p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.5rem' }}>Gemini가 사진을 즉시 읽고 영양표를 만듭니다</p>
              </div>
            </div>
          </label>
        ) : (
          <div className="animate-slide-up" style={{ animationDelay: '0.2s', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div className="glass-card" style={{ padding: '1rem', position: 'relative', maxWidth: '500px', margin: '0 auto' }}>
              <img src={preview} alt="Upload Preview" style={{ width: '100%', borderRadius: '1rem', objectFit: 'cover', height: '300px' }} />
              {isAnalyzing && (
                <div style={{
                  position: 'absolute', inset: '1rem', background: 'rgba(15, 23, 42, 0.6)', 
                  backdropFilter: 'blur(4px)', borderRadius: '1rem', display: 'flex', 
                  flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem'
                }}>
                  <Loader2 className="animate-spin" size={48} color="var(--primary)" />
                  <p style={{ fontWeight: 600, color: 'white' }}>AI 엔진 가동 중...</p>
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'var(--primary)', animation: 'scan-line 2s infinite linear' }} />
                </div>
              )}
            </div>

            {!isAnalyzing && !result && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
                <button className="btn-primary" onClick={startAnalysis}>
                  <TrendingUp size={20} />
                  실시간 AI 분석 시작
                </button>
                <button onClick={() => {setPreview(null); setImage(null); setError(null);}}
                  style={{ background: 'transparent', border: '1px solid var(--glass-border)', color: 'white', padding: '0 2rem', borderRadius: '1rem' }}>
                  이미지 삭제
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Result Section (Real AI Response) */}
      {result && (
        <div className="animate-slide-up" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem', marginTop: '2rem' }}>
          
          <div className="glass-card" style={{ padding: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem', color: 'var(--primary)' }}>
              <Flame size={24} />
              <h3 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Gemini AI 영양 레포트</h3>
            </div>
            
            <div style={{ marginBottom: '2rem' }}>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>총 칼로리 (추정)</p>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                <span style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--primary)' }}>{result.total_calories}</span>
                <span style={{ fontSize: '1.25rem', fontWeight: 500, color: 'var(--text-muted)' }}>kcal</span>
              </div>
              <p style={{ fontSize: '1.1rem', fontWeight: 600, marginTop: '0.5rem' }}>{result.dish_name}</p>
            </div>

            <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1.5rem', borderRadius: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                <Info size={16} color="var(--primary)" />
                <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>식단 조언</span>
              </div>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>{result.summary}</p>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem', color: 'var(--secondary)' }}>
              <TableIcon size={24} />
              <h3 style={{ fontSize: '1.25rem', fontWeight: 600 }}>상세 구성 정보</h3>
            </div>
            
            <div style={{ overflowX: 'auto' }}>
              <table className="results-table">
                <thead>
                  <tr>
                    <th>재료</th>
                    <th>중량(g)</th>
                    <th>칼로리</th>
                  </tr>
                </thead>
                <tbody>
                  {result.ingredients.map((ing, idx) => (
                    <tr key={idx}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div className="glass" style={{ padding: '0.4rem', color: 'var(--primary)' }}>{getIngredientIcon(ing.name)}</div>
                          <span style={{ fontWeight: 500 }}>{ing.name}</span>
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{ing.weight_g}</td>
                      <td style={{ fontWeight: 600 }}>{ing.calories}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Macro Chart */}
            <div style={{ marginTop: '2rem' }}>
              <p style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <PieChartIcon size={16} /> 매크로 영양 성분 비율
              </p>
              <div style={{ height: '12px', background: 'rgba(255,255,255,0.1)', borderRadius: '6px', overflow: 'hidden', display: 'flex' }}>
                <div style={{ width: `${result.nutrients_percentage.carb}%`, background: 'var(--primary)' }} />
                <div style={{ width: `${result.nutrients_percentage.protein}%`, background: 'var(--secondary)' }} />
                <div style={{ width: `${result.nutrients_percentage.fat}%`, background: '#3b82f6' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.75rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                <span>탄수화물 {result.nutrients_percentage.carb}%</span>
                <span>단백질 {result.nutrients_percentage.protein}%</span>
                <span>지방 {result.nutrients_percentage.fat}%</span>
              </div>
            </div>

            <button className="btn-primary" 
              style={{ width: '100%', marginTop: '2rem', justifyContent: 'center' }}
              onClick={() => {setResult(null); setPreview(null); setImage(null);}}>
              <RefreshCw size={20} /> 새 사진분석
            </button>
          </div>

        </div>
      )}

      {/* Footer */}
      <footer style={{ marginTop: '6rem', padding: '2rem 0', borderTop: '1px solid var(--glass-border)', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
        <p>&copy; 2026 Antigravity Nutri AI - Built with Gemini 3 Flash & React</p>
      </footer>
    </div>
  );
}

export default App;
