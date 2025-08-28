// mutations.js - GraphQL 뮤테이션 정의
import { gql } from '@apollo/client';

// 로봇 이동 뮤테이션
export const MOVE_ROBOT_TO_POSITION = gql`
  mutation MoveRobotToPosition($position: PositionInput!, $speed: Int) {
    moveRobotToPosition(position: $position, speed: $speed)
  }
`;

// 로봇 홈 이동 뮤테이션
export const HOME_ROBOT = gql`
  mutation HomeRobot {
    homeRobot
  }
`;

// 로봇 정지 뮤테이션
export const STOP_ROBOT = gql`
  mutation StopRobot {
    stopRobot
  }
`;

// 스크립트 실행 뮤테이션
export const EXECUTE_SCRIPT = gql`
  mutation ExecuteScript($script: String!) {
    executeScript(script: $script) {
      success
      executionTime
      error
      logs
    }
  }
`;

// 프로그램 저장 뮤테이션
export const SAVE_PROGRAM = gql`
  mutation SaveProgram($program: ProgramInput!) {
    saveProgram(program: $program) {
      id
      name
      script
      createdAt
      updatedAt
    }
  }
`;

// 프로그램 삭제 뮤테이션
export const DELETE_PROGRAM = gql`
  mutation DeleteProgram($id: String!) {
    deleteProgram(id: $id)
  }
`;

// 플러그인 활성화 뮤테이션
export const ENABLE_PLUGIN = gql`
  mutation EnablePlugin($id: String!) {
    enablePlugin(id: $id)
  }
`;

// 플러그인 비활성화 뮤테이션
export const DISABLE_PLUGIN = gql`
  mutation DisablePlugin($id: String!) {
    disablePlugin(id: $id)
  }
`;