// hello.h - RODI 2단계 C++ Native Addon 헤더 (3단계에서도 동일)
#ifndef RODI_HELLO_H
#define RODI_HELLO_H

#include <napi.h>
#include <string>

// C++ 함수 선언들
Napi::String Hello(const Napi::CallbackInfo& info);
Napi::String GetNodeVersion(const Napi::CallbackInfo& info);
Napi::Number Add(const Napi::CallbackInfo& info);
Napi::Object CreatePoint(const Napi::CallbackInfo& info);
Napi::Value ProcessArray(const Napi::CallbackInfo& info);

// 모듈 초기화 함수
Napi::Object Init(Napi::Env env, Napi::Object exports);

// 모듈 등록 매크로
NODE_API_MODULE(hello, Init)

#endif // RODI_HELLO_H