require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const axios = require('axios');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Initialize Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_API_KEY
);

// Stock API (Alpha Vantage)
const ALPHA_VANTAGE_BASE_URL = 'https://www.alphavantage.co/query';

// LLM API (Zhipu)
const ZHIPU_API_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';

// Helper function to get stock data
async function getStockData(symbol) {
  try {
    console.log('Fetching stock data for:', symbol);
    console.log('API Key configured:', process.env.ALPHA_VANTAGE_API_KEY ? 'Yes' : 'No');
    
    const response = await axios.get(ALPHA_VANTAGE_BASE_URL, {
      params: {
        function: 'GLOBAL_QUOTE',
        symbol: symbol,
        apikey: process.env.ALPHA_VANTAGE_API_KEY
      }
    });

    console.log('API Response:', JSON.stringify(response.data));
    
    const data = response.data;
    if (!data['Global Quote'] || !data['Global Quote']['01. symbol']) {
      console.error('Invalid API response:', data);
      throw new Error('Invalid response from Alpha Vantage API. Note: Free tier limited to 5 calls/day');
    }
    
    return {
      symbol: data['Global Quote']['01. symbol'],
      price: data['Global Quote']['05. price'],
      open: data['Global Quote']['02. open'],
      high: data['Global Quote']['03. high'],
      low: data['Global Quote']['04. low'],
      volume: data['Global Quote']['06. volume'],
      change: data['Global Quote']['09. change'],
      changePercent: data['Global Quote']['10. change percent'],
      latestTradingDay: data['Global Quote']['07. latest trading day']        
    };
    } else {
      throw new Error('Failed to get stock data');
    }
  } catch (error) {
    throw new Error(`Error fetching stock data: ${error.message}`);
  }
}

// Helper function to analyze with LLM
async function analyzeWithLLM(stockData) {
  const prompt = `
    You are a professional stock analyst. Analyze the following stock data and provide your analysis in JSON format only.
    
    Stock Data:
    - Symbol: ${stockData.symbol}
    - Price: ${stockData.price}
    - Open: ${stockData.open}
    - High: ${stockData.high}
    - Low: ${stockData.low}
    - Volume: ${stockData.volume}
    - Change: ${stockData.change} (${stockData.changePercent})
    
    Your analysis must include:
    1. summary: A brief summary of the stock's performance
    2. sentiment: Must be exactly one of: Bullish, Neutral, Bearish
    3. risk_level: Must be exactly one of: Low, Medium, High
    
    Return ONLY a valid JSON object with these three fields. No additional text, explanations, or markdown.
    
    Example output format:
    {"summary":"string","sentiment":"Bullish","risk_level":"Low"}
  `;

  try {
    const response = await axios.post(ZHIPU_API_URL, {
      model: 'glm-4',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7
    }, {
      headers: {
        'Authorization': `Bearer ${process.env.ZHIPU_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    const result = response.data.choices[0].message.content;
    
    // Clean and parse JSON
    const cleanedResult = result.replace(/```json|```/g, '').trim();
    return JSON.parse(cleanedResult);
  } catch (error) {
    throw new Error(`LLM analysis error: ${error.message}`);
  }
}

// Helper function to save to Supabase
async function saveAnalysis(stockData, analysis) {
  try {
    const { data, error } = await supabase
      .from('stock_analysis')
      .insert([{
        symbol: stockData.symbol,
        price: parseFloat(stockData.price),
        open: parseFloat(stockData.open),
        high: parseFloat(stockData.high),
        low: parseFloat(stockData.low),
        volume: stockData.volume,
        change: parseFloat(stockData.change),
        change_percent: stockData.changePercent,
        summary: analysis.summary,
        sentiment: analysis.sentiment,
        risk_level: analysis.risk_level,
        analyzed_at: new Date().toISOString()
      }]);

    if (error) throw error;
    return data;
  } catch (error) {
    throw new Error(`Database save error: ${error.message}`);
  }
}

// Routes
app.get('/api/stock/:symbol', async (req, res) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    const stockData = await getStockData(symbol);
    res.json(stockData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/analyze', async (req, res) => {
  try {
    const { symbol } = req.body;
    
    if (!symbol) {
      return res.status(400).json({ error: 'Stock symbol is required' });
    }

    // Get stock data
    const stockData = await getStockData(symbol);
    
    // Analyze with LLM
    const analysis = await analyzeWithLLM(stockData);
    
    // Save to database (optional)
    try {
      await saveAnalysis(stockData, analysis);
      console.log('Analysis saved to database');
    } catch (dbError) {
      console.warn('Failed to save to database:', dbError.message);
    }
    
    res.json({
      stockData,
      analysis
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/history', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('stock_analysis')
      .select('*')
      .order('analyzed_at', { ascending: false })
      .limit(20);

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/docs', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'docs.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});