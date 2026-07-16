import { defineStore } from 'pinia';
import { ref, reactive } from 'vue';

export const useSectionStore = defineStore('section', () => {
  const enabled = reactive({X:false, Y:false, Z:false}); // 每个剖切轴的启用状态
  const reversed = reactive({X:false, Y:false, Z:false}); // 每个剖切轴的反向状态
  const position = reactive({X:0, Y:0, Z:0}); // XYZ三个轴每个轴的剖面位置（帮助平面、控制球应该与其同步）
  const normal = reactive({X:[1, 0, 0], Y:[0, 1, 0], Z:[0, 0, 1]}); // XYZ三个轴每个轴的剖面法向量位置
  const rotation = reactive({X:[0,0,0,1], Y:[0,0,0,1], Z:[0,0,0,1]}); // XYZ每个轴的旋转四元数
  const controlBallVisible = ref(false); // 控制球可见性
  const activeAxis = ref(null); // 当前激活的剖切面
  const controlConstraint = reactive({ // 控制球轴约束
    translate: {
      X: true,
      Y: true,
      Z: true
    },
    rotate: {
      X: true,
      Y: true,
      Z: true
    }
  });

  function axisEnabled(axis) {
    return enabled[axis] ?? false;
  }

  function setAxisEnabled(axis, value) {
    enabled[axis] = value;
  }

  function axisReversed(axis) {
    return reversed[axis] ?? false;
  }

  function setAxisReversed(axis, value) {
    reversed[axis] = value;
  }

  function getAxisPosition(axis) {
    return position[axis] ?? 0;
  }

  function setAxisPosition(axis, value) {
    setAxisEnabled(axis, true);
    position[axis] = value;
  }

  function getAxisNormal(axis) {
    return normal[axis]; 
  }

  function setAxisNormal(axis, value) {
    normal[axis] = value;
  }

  function getAxisRotation(axis) {
    return rotation[axis];
  }

  function setAxisRotation(axis, value) {
    rotation[axis] = value;
  }

  function showControlBall() {
    controlBallVisible.value = true;
  }

  function hideControlBall() {
    controlBallVisible.value = false;
  }

  function getActiveAxis() {
    return activeAxis.value;
  }

  function setActiveAxis(axis) {
    activeAxis.value = axis;
  }

  function updateControlConstraint(axis) {
    clearConstraint();
    controlConstraint.translate.X = axis === 'X';
    controlConstraint.translate.Y = axis === 'Y';
    controlConstraint.translate.Z = axis === 'Z';

    controlConstraint.rotate.X = axis !== 'X';
    controlConstraint.rotate.Y = axis !== 'Y';
    controlConstraint.rotate.Z = axis !== 'Z';
  }

  function clearConstraint() {
    const rotate = controlConstraint.rotate;
    const translate = controlConstraint.translate;
    Object.keys(rotate).forEach(axis => {
      rotate[axis] = true;
    })
    Object.keys(translate).forEach(axis => {
      translate[axis] = true;
    })
  }

  return {
    enabled,
    reversed,
    position,
    normal,
    rotation,
    controlBallVisible,
    activeAxis,
    controlConstraint,
    axisEnabled,
    setAxisEnabled,
    axisReversed,
    setAxisReversed,
    getAxisPosition,
    setAxisPosition,
    getAxisNormal,
    setAxisNormal,
    getAxisRotation,
    setAxisRotation,
    showControlBall,
    hideControlBall,
    getActiveAxis,
    setActiveAxis,
    updateControlConstraint
  };
});
