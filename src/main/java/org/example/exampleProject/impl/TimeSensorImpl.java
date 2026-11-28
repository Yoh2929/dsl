/**
 */
package org.example.exampleProject.impl;

import org.eclipse.emf.ecore.EClass;

import org.example.exampleProject.ExampleProjectPackage;
import org.example.exampleProject.TimeSensor;

/**
 * <!-- begin-user-doc -->
 * An implementation of the model object '<em><b>Time Sensor</b></em>'.
 * <!-- end-user-doc -->
 *
 * @generated
 */
public class TimeSensorImpl extends SensorReadImpl implements TimeSensor {
	/**
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @generated
	 */
	protected TimeSensorImpl() {
		super();
	}

	/**
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @generated
	 */
	@Override
	protected EClass eStaticClass() {
		return ExampleProjectPackage.Literals.TIME_SENSOR;
	}

} //TimeSensorImpl
