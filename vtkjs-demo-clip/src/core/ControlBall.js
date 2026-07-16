import '@kitware/vtk.js/Rendering/Profiles/Geometry';
import '@kitware/vtk.js/Rendering/Profiles/Glyph';
import vtkWidgetManager from '@kitware/vtk.js/Widgets/Core/WidgetManager';
import vtkTransformControlsWidget from '@kitware/vtk.js/Widgets/Widgets3D/TransformControlsWidget';
import { useSectionStore } from './SectionStore';
import { vec3, quat } from 'gl-matrix';

// 控制球
export class ControlBall {
  constructor(renderer, renderWindow, blockActorEntries, clipping) {
    this.renderer = renderer;
    this.renderWindow = renderWindow;
    this.sectionStore = useSectionStore();
    this.clipping = clipping;

    this.widgetManager = vtkWidgetManager.newInstance();
    this.widgetManager.setRenderer(renderer); 

    this.controlBall = vtkTransformControlsWidget.newInstance();
    this.controlBallView = null;
    this.rotateHandles = this.controlBall.getWidgetState().getStatesWithLabel("rotateHandles"); // 控制球旋转手柄
    this.translateHandles = this.controlBall.getWidgetState().getStatesWithLabel("translateHandles"); // 控制球平移手柄
    this.defaultHandleColor = [[255, 0, 0], [0, 255, 0], [0, 0, 255]]; // 控制球手柄默认颜色

    this.init();
    this.clipping.init(blockActorEntries, renderWindow);

    this.hide();
  }

  // 初始化
  init() {
    const { TransformMode } = vtkTransformControlsWidget;
    this.controlBall.setMode(TransformMode.TRANSLATE);

    // 手动显示旋转控件，使平移和旋转同时可见
    this.rotateHandles.forEach((state) => {
      state.setVisible(true);
    });

    const transform = this.controlBall.getWidgetState().getTransform();

    transform.onModified(() => {
      const translation = transform.getTranslation();
      const rotation = transform.getRotation();

      if (translation[0]) this.sectionStore.setAxisPosition('X', translation[0]);
      if (translation[1]) this.sectionStore.setAxisPosition('Y', translation[1]);
      if (translation[2]) this.sectionStore.setAxisPosition('Z', translation[2]);

      if (rotation) {
        const normalMap = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1] };
        const newNormal = vec3.create();
        const activeAxis = this.sectionStore.getActiveAxis();
        const initialNormal = normalMap[activeAxis] || [1, 0, 0];

        vec3.transformQuat(newNormal, initialNormal, rotation);
        this.sectionStore.setAxisNormal(activeAxis, newNormal);
        this.sectionStore.setAxisRotation(activeAxis, [...rotation]);
      }

      this.renderer.resetCameraClippingRange();
    });

    this.controlBallView = this.widgetManager.addWidget(this.controlBall);
    this.controlBallView.setActiveScaleFactor(1);
    this.controlBallView.setUseActiveColor(true);
    this.controlBallView.setActiveColor([255, 255, 0]);

    this.controlBallView.getRepresentations().forEach((rep) =>
      rep.getActors().forEach((a) => {
        a.getProperty().setAmbient(1);
      })
    );

    // 使控制球始终渲染在模型前面，不被遮挡，可以点击控制球
    const offsetParams = {
      Polygon: { factor: -1, offset: -20000 },
      Line: { factor: -1, offset: -20000 },
      Point: { factor: -1, offset: -20000 },
    };
    this.controlBallView.getRepresentations().forEach((rep) => {
      rep.setCoincidentTopologyParameters(offsetParams);
    });
  }

  // 显示控制球
  show() {
    this.controlBallView?.setVisibility(true);
    this.sectionStore.showControlBall();
    this.renderWindow.render();
  }

  // 隐藏控制球
  hide() {
    this.controlBallView?.setVisibility(false);
    this.sectionStore.hideControlBall();
    this.renderWindow.render();
  }

  // 设置控制球位置
  setPosition(axis) {
    const pos = this.sectionStore.getAxisPosition(axis);
    const rot = this.sectionStore.getAxisRotation(axis);

    this.controlBall.getWidgetState().getTransform().setTranslation(
      axis === 'X' ? [pos, 0, 0] : axis === 'Y' ? [0, pos, 0] : [0, 0, pos]
    );
    this.controlBall.getWidgetState().getTransform().setRotation(rot);
  }

  // 更新轴约束
  updateConstraint() {
    const rotate = this.sectionStore.controlConstraint.rotate;
    const translate = this.sectionStore.controlConstraint.translate;

    // 设置禁用轴颜色
    this.rotateHandles.forEach(handle => {
      const axis = handle.getName().split(':')[1];
      if (!rotate[axis]) {
        handle.setColor3([128, 128, 128]);
      }
    });

    this.translateHandles.forEach(handle => {
      const axis = handle.getName().split(':')[1];
      if (!translate[axis]) {
        handle.setColor3([128, 128, 128]);
      }
    });

    // 设置禁用轴无法激活
    this.controlBallView.onActivateHandle(({selectedState}) => {
      if (!selectedState) return;
      const [type, axis] = selectedState.getName().split(':');
      if (type === 'translate'&& !translate[axis]) {
        this.controlBallView.getWidgetState().deactivate();
      }

      if (type === 'rotate' && !rotate[axis]) {
        this.controlBallView.getWidgetState().deactivate();
      }
    });

    this.renderWindow.render();
  }

  // 重置控制球手柄颜色
  resetHandleColor() {
    for (let i = 0; i < 3; ++i) {
      this.rotateHandles[i].setColor3(this.defaultHandleColor[i]);
      this.translateHandles[i].setColor3(this.defaultHandleColor[i]);
    }
  } 
}
