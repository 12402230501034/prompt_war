import { GoogleGenerativeAI } from '@google/generative-ai';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const keys = [
  process.env.GEMINI_API_KEY,
  process.env.VITE_FIREBASE_API_KEY,
  process.env.VITE_GOOGLE_MAPS_API_KEY
].filter(Boolean) as string[];

const models = ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-2.0-flash-exp', 'gemini-pro'];

async function testKeys() {
  for (const key of keys) {
    const maskedKey = key.substring(0, 8) + '...';
    console.log(`\nTesting key: ${maskedKey}`);
    const genAI = new GoogleGenerativeAI(key);
    
    for (const modelName of models) {
      try {
        console.log(`  Targeting model: ${modelName}`);
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent("Hello, respond with 'OK' if you see this.");
        const text = result.response.text();
        console.log(`  ✅ Success with ${modelName}: "${text.trim()}"`);
        console.log(`  !!! USE THIS KEY: ${key}`);
        return; // Stop if we find one that works
      } catch (err: any) {
        console.log(`  ❌ Failed with ${modelName}: ${err.message?.substring(0, 100)}...`);
      }
    }
  }
}

testKeys().catch(console.error);
