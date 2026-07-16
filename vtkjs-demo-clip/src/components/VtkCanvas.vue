<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import '@kitware/vtk.js/Rendering/Profiles/Geometry';
import '@kitware/vtk.js/Rendering/Profiles/Glyph';
import vtkActor from '@kitware/vtk.js/Rendering/Core/Actor';
import vtkConeSource from '@kitware/vtk.js/Filters/Sources/ConeSource';
import vtkFullScreenRenderWindow from '@kitware/vtk.js/Rendering/Misc/FullScreenRenderWindow';
import vtkMapper from '@kitware/vtk.js/Rendering/Core/Mapper';
import vtkTriangleFilter from '@kitware/vtk.js/Filters/General/TriangleFilter';
import { useSectionStore } from '../core/SectionStore';
import { ControlBall } from '../core/ControlBall';
import { Clipping } from '../core/Clipping';
import { HelpPlane } from '../core/HelpPlane';

const container = ref(null);
const sectionStore = useSectionStore();
let blockActorEntries = []; // 这里只放 mapper

let fullScreenRenderWindow = vtkFullScreenRenderWindow.newInstance({
  container: container.value
});
let renderer = fullScreenRenderWindow.getRenderer();
let renderWindow = fullScreenRenderWindow.getRenderWindow();
let interactor = renderWindow.getInteractor();

const clipping = new Clipping();
const controlBall = new ControlBall(renderer, renderWindow, blockActorEntries, clipping); 
const helpPlane = new HelpPlane(interactor, renderer, controlBall);

// 正向剖切
const helpPlaneVisibleX = computed({
  get() {
    return sectionStore.axisEnabled('X');
  },
  set(value) {
    sectionStore.setAxisEnabled('X', value);
    if (!value) controlBall.hide();
  }
});
const helpPlaneVisibleY = computed({
  get() {
    return sectionStore.axisEnabled('Y');
  },
  set(value) {
    sectionStore.setAxisEnabled('Y', value);
    if (!value) controlBall.hide();
  }
});
const helpPlaneVisibleZ = computed({
  get() {
    return sectionStore.axisEnabled('Z');
  },
  set(value) {
    sectionStore.setAxisEnabled('Z', value);
    if (!value) controlBall.hide();
  }
});

// 反向剖切
const helpPlaneReversedX = computed({
  get() {
    return sectionStore.axisReversed('X');
  },
  set(value) {
    sectionStore.setAxisReversed('X', value);
  }
});
const helpPlaneReversedY = computed({
  get() {
    return sectionStore.axisReversed('Y');
  },
  set(value) {
    sectionStore.setAxisReversed('Y', value);
  }
});
const helpPlaneReversedZ = computed({
  get() {
    return sectionStore.axisReversed('Z');
  },
  set(value) {
    sectionStore.setAxisReversed('Z', value);
  }
});

function vtkInit() {
  // 生成圆锥
  const coneSource = vtkConeSource.newInstance({
    center: [0, 0, 0],
  });
  const triangleFilter = vtkTriangleFilter.newInstance();
  const mapper = vtkMapper.newInstance();
  triangleFilter.setInputConnection(coneSource.getOutputPort());
  mapper.setInputConnection(triangleFilter.getOutputPort());
  const actor = vtkActor.newInstance();
  actor.setMapper(mapper);
  blockActorEntries.push(mapper);
  renderer.addActor(actor);

  // 添加帮助平面（初始不可见）
  Object.keys(helpPlane.helpPlaneActors).forEach(axis => {
    helpPlane.helpPlaneActors[axis].setVisibility(false);
    renderer.addActor(helpPlane.helpPlaneActors[axis]);
  });

  renderer.resetCamera();
  renderWindow.render();
}

onMounted(() => {
  vtkInit();
});


// 监听剖切参数变化
watch(
  () => [sectionStore.position, sectionStore.enabled, sectionStore.reversed, sectionStore.normal],
  () => {
    Object.keys(sectionStore.enabled).forEach(axis => {
      const visible = sectionStore.axisEnabled(axis);
      helpPlane.helpPlaneActors[axis].setVisibility(visible);
    })
    clipping?.apply();
    ['X', 'Y', 'Z'].forEach(axis => {
      helpPlane.updatePosition(axis);
    });
    renderWindow.render();
  },
  { deep: true }
)

// 监听激活的轴
watch(
  () => sectionStore.activeAxis,
  () => {
    const axis = sectionStore.getActiveAxis();
    sectionStore.updateControlConstraint(axis);
    controlBall.resetHandleColor();
    controlBall.updateConstraint();
  }
)
</script>

<template>
  <div ref="container" style="width: 100%; height: 100hv; position: relative;">
    <div style="position: absolute; top: 10px; left: 10px; z-index: 10; display: flex; flex-direction: column; gap: 4px; background: rgba(255,255,255,0.8); padding: 8px; border-radius: 4px;">
      <label><input type="checkbox" v-model="helpPlaneVisibleX" /> 沿X轴剖切</label>
      <label v-if="helpPlaneVisibleX" style="margin-left: 20px;"><input type="checkbox" v-model="helpPlaneReversedX" /> 反向</label>
      <label><input type="checkbox" v-model="helpPlaneVisibleY" /> 沿Y轴剖切</label>
      <label v-if="helpPlaneVisibleY" style="margin-left: 20px;"><input type="checkbox" v-model="helpPlaneReversedY" /> 反向</label>
      <label><input type="checkbox" v-model="helpPlaneVisibleZ" /> 沿Z轴剖切</label>
      <label v-if="helpPlaneVisibleZ" style="margin-left: 20px;"><input type="checkbox" v-model="helpPlaneReversedZ" /> 反向</label>
    </div>
  </div>
</template>
