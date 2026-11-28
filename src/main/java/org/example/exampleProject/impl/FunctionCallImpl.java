/**
 */
package org.example.exampleProject.impl;

import java.util.Collection;

import org.eclipse.emf.common.notify.Notification;
import org.eclipse.emf.common.notify.NotificationChain;

import org.eclipse.emf.common.util.EList;

import org.eclipse.emf.ecore.EClass;
import org.eclipse.emf.ecore.InternalEObject;

import org.eclipse.emf.ecore.impl.ENotificationImpl;

import org.eclipse.emf.ecore.util.EObjectContainmentEList;
import org.eclipse.emf.ecore.util.InternalEList;

import org.example.exampleProject.ExampleProjectPackage;
import org.example.exampleProject.Expression;
import org.example.exampleProject.FunctionCall;
import org.example.exampleProject.FunctionDef;

/**
 * <!-- begin-user-doc -->
 * An implementation of the model object '<em><b>Function Call</b></em>'.
 * <!-- end-user-doc -->
 * <p>
 * The following features are implemented:
 * </p>
 * <ul>
 *   <li>{@link org.example.exampleProject.impl.FunctionCallImpl#getExpression <em>Expression</em>}</li>
 *   <li>{@link org.example.exampleProject.impl.FunctionCallImpl#getFunctionDef <em>Function Def</em>}</li>
 * </ul>
 *
 * @generated
 */
public class FunctionCallImpl extends StatementImpl implements FunctionCall {
	/**
	 * The cached value of the '{@link #getExpression() <em>Expression</em>}' containment reference list.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @see #getExpression()
	 * @generated
	 * @ordered
	 */
	protected EList<Expression> expression;

	/**
	 * The cached value of the '{@link #getFunctionDef() <em>Function Def</em>}' reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @see #getFunctionDef()
	 * @generated
	 * @ordered
	 */
	protected FunctionDef functionDef;

	/**
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @generated
	 */
	protected FunctionCallImpl() {
		super();
	}

	/**
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @generated
	 */
	@Override
	protected EClass eStaticClass() {
		return ExampleProjectPackage.Literals.FUNCTION_CALL;
	}

	/**
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @generated
	 */
	@Override
	public EList<Expression> getExpression() {
		if (expression == null) {
			expression = new EObjectContainmentEList<Expression>(Expression.class, this, ExampleProjectPackage.FUNCTION_CALL__EXPRESSION);
		}
		return expression;
	}

	/**
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @generated
	 */
	@Override
	public FunctionDef getFunctionDef() {
		if (functionDef != null && functionDef.eIsProxy()) {
			InternalEObject oldFunctionDef = (InternalEObject)functionDef;
			functionDef = (FunctionDef)eResolveProxy(oldFunctionDef);
			if (functionDef != oldFunctionDef) {
				if (eNotificationRequired())
					eNotify(new ENotificationImpl(this, Notification.RESOLVE, ExampleProjectPackage.FUNCTION_CALL__FUNCTION_DEF, oldFunctionDef, functionDef));
			}
		}
		return functionDef;
	}

	/**
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @generated
	 */
	public FunctionDef basicGetFunctionDef() {
		return functionDef;
	}

	/**
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @generated
	 */
	@Override
	public void setFunctionDef(FunctionDef newFunctionDef) {
		FunctionDef oldFunctionDef = functionDef;
		functionDef = newFunctionDef;
		if (eNotificationRequired())
			eNotify(new ENotificationImpl(this, Notification.SET, ExampleProjectPackage.FUNCTION_CALL__FUNCTION_DEF, oldFunctionDef, functionDef));
	}

	/**
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @generated
	 */
	@Override
	public NotificationChain eInverseRemove(InternalEObject otherEnd, int featureID, NotificationChain msgs) {
		switch (featureID) {
			case ExampleProjectPackage.FUNCTION_CALL__EXPRESSION:
				return ((InternalEList<?>)getExpression()).basicRemove(otherEnd, msgs);
		}
		return super.eInverseRemove(otherEnd, featureID, msgs);
	}

	/**
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @generated
	 */
	@Override
	public Object eGet(int featureID, boolean resolve, boolean coreType) {
		switch (featureID) {
			case ExampleProjectPackage.FUNCTION_CALL__EXPRESSION:
				return getExpression();
			case ExampleProjectPackage.FUNCTION_CALL__FUNCTION_DEF:
				if (resolve) return getFunctionDef();
				return basicGetFunctionDef();
		}
		return super.eGet(featureID, resolve, coreType);
	}

	/**
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @generated
	 */
	@SuppressWarnings("unchecked")
	@Override
	public void eSet(int featureID, Object newValue) {
		switch (featureID) {
			case ExampleProjectPackage.FUNCTION_CALL__EXPRESSION:
				getExpression().clear();
				getExpression().addAll((Collection<? extends Expression>)newValue);
				return;
			case ExampleProjectPackage.FUNCTION_CALL__FUNCTION_DEF:
				setFunctionDef((FunctionDef)newValue);
				return;
		}
		super.eSet(featureID, newValue);
	}

	/**
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @generated
	 */
	@Override
	public void eUnset(int featureID) {
		switch (featureID) {
			case ExampleProjectPackage.FUNCTION_CALL__EXPRESSION:
				getExpression().clear();
				return;
			case ExampleProjectPackage.FUNCTION_CALL__FUNCTION_DEF:
				setFunctionDef((FunctionDef)null);
				return;
		}
		super.eUnset(featureID);
	}

	/**
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @generated
	 */
	@Override
	public boolean eIsSet(int featureID) {
		switch (featureID) {
			case ExampleProjectPackage.FUNCTION_CALL__EXPRESSION:
				return expression != null && !expression.isEmpty();
			case ExampleProjectPackage.FUNCTION_CALL__FUNCTION_DEF:
				return functionDef != null;
		}
		return super.eIsSet(featureID);
	}

} //FunctionCallImpl
