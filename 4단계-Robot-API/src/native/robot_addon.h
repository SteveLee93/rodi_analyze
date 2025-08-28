#ifndef ROBOT_ADDON_H
#define ROBOT_ADDON_H

#include <napi.h>
#include "robot_simulator.h"

// 로봇 API 함수들의 선언
Napi::Boolean RobotInit(const Napi::CallbackInfo& info);
Napi::Boolean RobotMoveToPosition(const Napi::CallbackInfo& info);
Napi::Boolean RobotMoveRelative(const Napi::CallbackInfo& info);
Napi::Boolean RobotStop(const Napi::CallbackInfo& info);
Napi::Boolean RobotEmergencyStop(const Napi::CallbackInfo& info);
Napi::Object RobotGetCurrentPosition(const Napi::CallbackInfo& info);
Napi::Object RobotGetStatus(const Napi::CallbackInfo& info);
Napi::Boolean RobotResetToHome(const Napi::CallbackInfo& info);

// 모듈 초기화 함수
Napi::Object Init(Napi::Env env, Napi::Object exports);

#endif // ROBOT_ADDON_H