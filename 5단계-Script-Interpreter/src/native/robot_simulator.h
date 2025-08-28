#ifndef ROBOT_SIMULATOR_H
#define ROBOT_SIMULATOR_H

#include <string>
#include <vector>
#include <map>

// 로봇 위치 구조체
struct Position {
    double x;
    double y;
    double z;
    double rx;
    double ry; 
    double rz;
    
    Position() : x(0), y(0), z(0), rx(0), ry(0), rz(0) {}
    Position(double x, double y, double z, double rx = 0, double ry = 0, double rz = 0)
        : x(x), y(y), z(z), rx(rx), ry(ry), rz(rz) {}
};

// 로봇 상태 열거형
enum class RobotStatus {
    IDLE,
    MOVING,
    ERROR,
    EMERGENCY_STOP
};

// 로봇 시뮬레이터 클래스
class RobotSimulator {
private:
    Position currentPosition;
    Position targetPosition;
    RobotStatus status;
    double maxSpeed;
    double acceleration;
    bool isMoving;
    std::string lastError;
    
    // 작업 공간 제한
    Position workspaceMin;
    Position workspaceMax;
    
    // 내부 헬퍼 함수들
    bool isPositionValid(const Position& pos);
    double calculateDistance(const Position& from, const Position& to);
    void validatePosition(const Position& pos);

public:
    RobotSimulator();
    ~RobotSimulator();
    
    // 로봇 이동 함수들
    bool moveToPosition(const Position& position, double speed = 100.0);
    bool moveRelative(const Position& offset, double speed = 100.0);
    bool stop();
    bool emergencyStop();
    
    // 상태 조회 함수들
    Position getCurrentPosition() const;
    Position getTargetPosition() const;
    RobotStatus getStatus() const;
    std::string getStatusString() const;
    double getProgress() const; // 이동 진행률 (0-100)
    std::string getLastError() const;
    
    // 설정 함수들
    void setMaxSpeed(double speed);
    void setAcceleration(double acc);
    void setWorkspace(const Position& min, const Position& max);
    
    // 시뮬레이션 업데이트 (실시간 시뮬레이션용)
    void update(double deltaTime);
    
    // 안전 기능
    bool isInWorkspace(const Position& pos) const;
    bool isEmergencyStopped() const;
    void resetEmergencyStop();
    
    // 유틸리티 함수들
    std::map<std::string, double> getSystemInfo() const;
    void resetToHome();
};

#endif // ROBOT_SIMULATOR_H